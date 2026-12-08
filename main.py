from flask import Flask, request

from routes.books import books

app = Flask(__name__, static_folder="frontend/dist", static_url_path="")
app.register_blueprint(books)


@app.get("/")
def index():
    return app.send_static_file("index.html")


@app.errorhandler(404)
def spa_fallback(e):

    if request.path.startswith("/api/"):
        return e
    return app.send_static_file("index.html")


if __name__ == "__main__":
    app.run(debug=True)
