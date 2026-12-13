# Budget Tracker

Budget Tracker is a web application to manage personal income and expenses in the browser (smartphone and PC).

## Technologies
- Frontend: HTML, CSS, JavaScript, Chart.js
- Backend: Node.js, Express.js
- Database: SQLite (better-sqlite3)

## Start the project

npm install
npm start
Then http://localhost:3000

## API (Sprint 1)
| Method | Route | Description |
|---|---|---|
| GET | /api/categories | all categories |
| GET | /api/transactions | all transactions |
| POST | /api/transactions | create a transaction |
| PUT | /api/transactions/:id | update a transaction |
| DELETE | /api/transactions/:id | delete a transaction |