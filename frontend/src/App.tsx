import { useEffect, useState } from "react";


export interface Book {
  id: number;
  title: string;
  author: string;
  quantity: number;
}

type Draft = Omit<Book, "id"> & { id?: number };
const EMPTY: Draft = { title: "", author: "", quantity: 0 };

interface BooksTableProps {
  books: Book[];
  selectedId?: number;
  onSelect?: (book: Book) => void;
}

const cell = "border border-gray-400 px-2 py-1";

export const BooksTable: React.FC<BooksTableProps> = ({ books, selectedId, onSelect }) => {
  return (
    <table className="w-full border-collapse border border-gray-400">
      <thead className="bg-gray-100">
        <tr>
          <th className={`${cell} text-left`}>ID</th>
          <th className={`${cell} text-left`}>Título</th>
          <th className={`${cell} text-left`}>Autor</th>
          <th className={`${cell} text-right`}>Cantidad</th>
        </tr>
      </thead>
      <tbody>
        {books.length === 0 ? (
          <tr>
            <td className={`${cell} text-center text-gray-500`} colSpan={4}>
              No se encontraron libros.
            </td>
          </tr>
        ) : (
          books.map((book) => (
            <tr
              key={book.id}
              onClick={onSelect && (() => onSelect(book))}
              className={
                book.id === selectedId ? "bg-blue-100" : onSelect ? "cursor-pointer hover:bg-gray-50" : ""
              }
            >
              <td className={cell}>{book.id}</td>
              <td className={cell}>{book.title}</td>
              <td className={cell}>{book.author}</td>
              <td className={`${cell} text-right`}>{book.quantity}</td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  );
};


async function fetchBooks(maxQuantity?: number) {
  const response = await fetch(maxQuantity === undefined ? "/api/books" : `/api/books?max_quantity=${maxQuantity}`)
  return (await response.json()) as Book[]
}

const FIELD_ES: Record<string, string> = { id: "ID", title: "Título", author: "Autor", quantity: "Cantidad" }

const STATUS_ES: Record<number, string> = {
  404: "Libro no encontrado",
  409: "Ya existe un libro con ese ID",
}

async function saveBook(draft: Draft, id?: number) {
  const response = await fetch(id === undefined ? "/api/books" : `/api/books/${id}`, {
    method: id === undefined ? "POST" : "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(draft),
  })
  const json = await response.json()
  if (!response.ok) {
    throw new Error(
      // Flask-WTF errors: {"campo": ["mensaje", ...]}, messages already in Spanish
      (json.errors && Object.entries(json.errors as Record<string, string[]>)
        .map(([field, msgs]) => `${FIELD_ES[field] ?? field}: ${msgs.join(", ")}`).join(", "))
        ?? STATUS_ES[response.status] ?? `Error ${response.status}`
    )
  }
}

const BookForm: React.FC<{
  initial: Draft;
  submitLabel: string;
  showId?: boolean;
  onSubmit: (draft: Draft) => Promise<void>;
  onCancel: () => void;
}> = ({ initial, submitLabel, showId, onSubmit, onCancel }) => {
  const [draft, setDraft] = useState(initial)
  const [error, setError] = useState("")

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    try {
      await onSubmit(draft)
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <form onSubmit={submit} className="my-3 flex flex-wrap items-center gap-2">
      {showId && (
        <input aria-label="ID" placeholder="ID (automático)" className="w-24" type="number" min={1} value={draft.id ?? ""}
          onChange={e => setDraft({ ...draft, id: e.target.value === "" ? undefined : Number(e.target.value) })} />
      )}
      <input aria-label="Título" placeholder="Título" value={draft.title}
        onChange={e => setDraft({ ...draft, title: e.target.value })} />
      <input aria-label="Autor" placeholder="Autor" value={draft.author}
        onChange={e => setDraft({ ...draft, author: e.target.value })} />
      <input aria-label="Cantidad" className="w-20" type="number" min={0} value={draft.quantity}
        onChange={e => setDraft({ ...draft, quantity: Number(e.target.value) })} />
      <button type="submit">{submitLabel}</button>
      <button type="button" onClick={onCancel}>Cancelar</button>
      {error && <p role="alert" className="w-full text-red-700">{error}</p>}
    </form>
  )
}

const LOW_STOCK = 2

export default function App() {
  const [books, setBooks] = useState<Book[]>([])
  const [isFetchingBooks, setIsFetchingBooks] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [isAdding, setIsAdding] = useState(false)
  const [selected, setSelected] = useState<Book | null>(null)
  const [onlyLowStock, setOnlyLowStock] = useState(false)

  const [units, setUnits] = useState(0)

  // on books changed update the units, looks ugly but works
  useEffect(() => {
    let total = 0

    for (let i = 0; i < books.length; i++) {
      const book = books[i]
      total += book.quantity
    }

    setUnits(total)
  }, [books])


  // runs on mount and every time the filter is toggled
  useEffect(() => {
    refreshClicked()
  }, [onlyLowStock])


  function editClicked() {
    setIsEditing(!isEditing)
    setSelected(null)
  }

  async function updateSelected(draft: Draft) {
    await saveBook(draft, selected!.id)
    setSelected(null)
    refreshClicked()
  }

  async function addBook(draft: Draft) {
    await saveBook(draft)
    setIsAdding(false)
    refreshClicked()
  }

  function refreshClicked() {
    setIsFetchingBooks(true)

    fetchBooks(onlyLowStock ? LOW_STOCK : undefined).then(fetchedBooks => {
      setBooks(fetchedBooks)
      setIsFetchingBooks(false)
    })
  }

  return (
    <>
      <h1 className="mb-2 text-2xl font-bold">Sistema de Inventario - Biblioteca</h1>
      <hr />

      <div className="flex gap-2">
        <button onClick={() => setIsAdding(!isAdding)}>Agregar</button>
        <button onClick={refreshClicked} disabled={isFetchingBooks}>Recargar</button>
        <button onClick={editClicked} className={isEditing ? "bg-gray-300" : ""}>Editar</button>
      </div>

      {isAdding && (
        <BookForm initial={EMPTY} submitLabel="Agregar" showId onSubmit={addBook} onCancel={() => setIsAdding(false)} />
      )}

      {isEditing && <>
        {selected
          ? <BookForm key={selected.id} initial={selected} submitLabel="Guardar"
            onSubmit={updateSelected} onCancel={() => setSelected(null)} />
          : <p className="my-3 text-gray-600">Selecciona un libro de la tabla para editarlo.</p>}
      </>}
      <fieldset className="my-3 flex gap-2 rounded-sm border border-gray-300 px-3 pb-2">
        <legend className="px-1 font-semibold">Filtros</legend>
        <button onClick={() => setOnlyLowStock(!onlyLowStock)} aria-pressed={onlyLowStock}
          className={onlyLowStock ? "bg-gray-300" : ""}>
          Ver existencias bajas
        </button>
      </fieldset>

      <BooksTable books={books} selectedId={selected?.id} onSelect={isEditing ? setSelected : undefined} />

      <hr />

      <p className="mb-2 text-mb">Unidades Total: <strong className="font-bold">{units}</strong></p>
    </>
  );
}
