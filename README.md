# Little Lemon — Restaurant Website & Reservation System

A full-stack restaurant website built as a project for the Meta Full Stack Developer course on Coursera.

Little Lemon is a Mediterranean restaurant website featuring restaurant information, a menu page, and an interactive table reservation system.

## Features

- **Home page** — Restaurant introduction and featured content.
- **About page** — Restaurant story and information.
- **Menu page** — Restaurant menu presentation.
- **Reservations** — Interactive table booking form.
- **Date selection** — View reservations for a selected date.
- **Available time slots** — Booked time slots are automatically disabled.
- **Duplicate booking prevention** — Prevents multiple reservations for the same date and time.
- **Live reservation list** — Displays reservations for the selected date.
- **Empty state** — Displays a message when no bookings exist.

## Technology Stack

### Frontend
- React
- JavaScript
- Vite
- React Router
- CSS

### Backend
- Python
- Django
- Django REST-style JSON endpoints
- MySQL

## Project Structure

```text
LittleLemon/
├── backend/
│   ├── myapp/
│   ├── myproject/
│   ├── manage.py
│   ├── requirements.txt
│   ├── .env.example
│   └── .env
├── frontend/
│   ├── src/
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

## Local Setup

### Prerequisites

- Python 3.11
- Node.js and npm
- MySQL

### 1. Clone the repository

```bash
git clone YOUR_REPOSITORY_URL
cd LittleLemon
```

### 2. Configure the backend

```bash
cd backend

python3.11 -m venv .venv
source .venv/bin/activate

pip install -r requirements.txt
```

Create a `.env` file using `.env.example` as a template. Add your own Django secret key and MySQL database credentials.

Create a MySQL database named `littlelemon`, then run:

```bash
python3 manage.py migrate
python3 manage.py runserver
```

The backend will be available at:

`http://127.0.0.1:8000/`

### 3. Configure the frontend

Open another terminal:

```bash
cd LittleLemon/frontend

npm install
npm run dev
```

The frontend will be available at:

`http://localhost:5173/`

## Reservation API

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/` | API information |
| GET | `/api/bookings/` | Retrieve all reservations |
| GET | `/api/bookings/?date=YYYY-MM-DD` | Retrieve reservations for a date |
| POST | `/api/bookings/` | Create a reservation |

### Example reservation request

```json
{
  "first_name": "Elena",
  "reservation_date": "2026-12-15",
  "reservation_slot": 1140
}
```

Reservation slots are represented as minutes after midnight. For example, `1140` represents 19:00.

## Testing

The backend was verified for:

- API accessibility
- JSON reservation retrieval
- Reservation creation
- Date-based filtering
- Duplicate reservation prevention
- Invalid date handling

## Project Status

Developed as a learning and portfolio project as part of the Meta Full Stack Developer course on Coursera.