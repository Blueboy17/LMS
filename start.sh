#!/bin/bash

# Define colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}Starting Leave Management System...${NC}\n"

# 1. Start the Backend API (FastAPI) in the background
echo -e "${GREEN}Starting FastAPI Backend on port 8000...${NC}"
uvicorn main:app --port 8000 --reload &
BACKEND_PID=$!

# 2. Start the Frontend (React/Vite) in the background
echo -e "${GREEN}Starting React Frontend on port 5173...${NC}"
cd frontend
npm run dev &
FRONTEND_PID=$!

echo -e "\n${BLUE}Both servers are running!${NC}"
echo "Backend API: http://localhost:8000"
echo "Frontend UI: http://localhost:5173"
echo "Press Ctrl+C to stop both servers."

# Trap Ctrl+C (SIGINT) to kill both background processes
trap "echo -e '\nStopping servers...'; kill $BACKEND_PID $FRONTEND_PID; exit" SIGINT

# Wait indefinitely so the script doesn't exit immediately
wait
