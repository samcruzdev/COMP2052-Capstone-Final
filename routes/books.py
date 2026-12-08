import sqlite3

from flask import Blueprint, request
from flask_wtf import FlaskForm
from pydantic import BaseModel
from werkzeug.datastructures import ImmutableMultiDict
from wtforms import Field, StringField
from wtforms.validators import Length, NumberRange, StopValidation

from db import db


class Book(BaseModel):
    id: int
    title: str
    author: str
    quantity: int


def required(form, field):
    if not field.raw_data or field.raw_data[0] is None:
        raise StopValidation("es obligatorio")


def optional(form, field):
    if not field.raw_data or field.raw_data[0] is None:
        field.data = None
        raise StopValidation()


def of_type(t: type, message: str):
    def check(form, field):
        if type(field.data) is not t:
            raise StopValidation(message)
    return check


def strip(value):
    return value.strip() if isinstance(value, str) else value


def text_field():
    return StringField(filters=[strip], validators=[
        required, of_type(str, "debe ser texto"), Length(min=1, message="no puede estar vacío"),
    ])


class BookForm(FlaskForm):
    class Meta:
        csrf = False

    title = text_field()
    author = text_field()
    quantity = Field(validators=[
        required, of_type(int, "debe ser un número entero"), NumberRange(min=0, message="debe ser mayor o igual a 0"),
    ])


class CreateBookForm(BookForm):
    id = Field(validators=[
        optional, of_type(int, "debe ser un número entero"), NumberRange(min=1, message="debe ser mayor que 0"),
    ])


books = Blueprint("books", __name__, url_prefix="/api")


@books.get("/books")
def list_books():
    max_quantity = request.args.get("max_quantity", type=int)
    if max_quantity is None:
        if "max_quantity" in request.args:
            return {"error": "max_quantity must be an integer"}, 400
        rows = db.fetch_many(Book, "SELECT * FROM books ORDER BY title")
    else:
        rows = db.fetch_many(Book, "SELECT * FROM books WHERE quantity <= ? ORDER BY title", max_quantity)
    return [b.model_dump() for b in rows]


def _parse_body(form_cls: type[BookForm] = BookForm):
    body = request.get_json(silent=True)
    form = form_cls(formdata=ImmutableMultiDict(body if isinstance(body, dict) else {}))
    if not form.validate():
        return None, ({"errors": form.errors}, 400)  # {"field": ["mensaje", ...]}
    return form, None


@books.post("/books")
def create_book():
    new, err = _parse_body(CreateBookForm)
    if err:
        return err
    try:
        book = db.fetch_one(
            Book,
            "INSERT INTO books (id, title, author, quantity) VALUES (?, ?, ?, ?) RETURNING *",
            new.id.data, new.title.data, new.author.data, new.quantity.data,
        )
    except sqlite3.IntegrityError:
        return {"error": f"a book with id {new.id.data} already exists"}, 409
    return book.model_dump(), 201


@books.put("/books/<int:book_id>")
def update_book(book_id: int):
    new, err = _parse_body()
    if err:
        return err
    book = db.fetch_one_or_none(
        Book,
        "UPDATE books SET title = ?, author = ?, quantity = ? WHERE id = ? RETURNING *",
        new.title.data, new.author.data, new.quantity.data, book_id,
    )
    if book is None:
        return {"error": "book not found"}, 404
    return book.model_dump()
