FROM python:3.12-slim

WORKDIR /app
ENV PYTHONUNBUFFERED=1
ENV PYTHONPATH=/app/apps/worker/src

COPY apps/worker apps/worker
RUN pip install --no-cache-dir -e apps/worker

EXPOSE 8000
CMD ["uvicorn", "report_worker.main:app", "--host", "0.0.0.0", "--port", "8000"]

