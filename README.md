# Projecto Final - Manejador de inventario

Manejador de inventario de libros: registra títulos y autores, y controla cuántas copias hay de cada uno. Backend en Flask con SQLite y frontend en React, servidos juntos desde un solo servidor.

## Stack

- **Lenguaje**: Python
- **Backend**: Flask
- **Frontend**: React.js

## Requisitos
- Python 3.14 o superior
- venv o uv
- Node.js (con npm)

## Instalación

```sh
uv sync
cd frontend && npm install
```

## Desarrollo

Ejecuta ambos en terminales separadas:

```sh
uv run main.py
cd frontend && npm run dev
```

Vite reenvía las peticiones a `/api` hacia Flask, así que usa la URL de Vite mientras desarrollas.

## Producción

```sh
cd frontend && npm run build
cd .. && uv run main.py
```

## Pruebas

```sh
uv run pytest
```
