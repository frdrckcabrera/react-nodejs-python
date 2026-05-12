import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI

from report_worker.database import close_pool, get_pool
from report_worker.queue import run_report_worker
from report_worker.reports import process_report_job

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")


@asynccontextmanager
async def lifespan(app: FastAPI):
    await get_pool()
    stop_event = asyncio.Event()
    worker_task = asyncio.create_task(run_report_worker(stop_event))
    try:
        yield
    finally:
        stop_event.set()
        worker_task.cancel()
        await asyncio.gather(worker_task, return_exceptions=True)
        await close_pool()


app = FastAPI(title="Sales Reporting Worker", version="0.1.0", lifespan=lifespan)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "sales-reporting-worker"}


@app.post("/reports/{job_id}/process")
async def process_report(job_id: str):
    await process_report_job(job_id)
    return {"status": "processed", "jobId": job_id}

