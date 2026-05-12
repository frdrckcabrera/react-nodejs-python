import asyncio
import logging

from redis.asyncio import Redis
from redis.exceptions import ResponseError

from report_worker.config import get_settings
from report_worker.reports import process_report_job

logger = logging.getLogger(__name__)

STREAM_NAME = "report-jobs"
GROUP_NAME = "report-workers"


async def run_report_worker(stop_event: asyncio.Event) -> None:
    settings = get_settings()
    redis = Redis.from_url(settings.redis_url, decode_responses=True)

    try:
        await ensure_consumer_group(redis)

        while not stop_event.is_set():
            response = await redis.xreadgroup(
                GROUP_NAME,
                settings.worker_consumer,
                {STREAM_NAME: ">"},
                count=1,
                block=5000,
            )

            for _, messages in response:
                for message_id, payload in messages:
                    job_id = payload.get("jobId")
                    if not job_id:
                        await redis.xack(STREAM_NAME, GROUP_NAME, message_id)
                        continue

                    try:
                        logger.info("Processing report job %s", job_id)
                        await process_report_job(job_id, redis=redis)
                        await redis.xack(STREAM_NAME, GROUP_NAME, message_id)
                    except Exception:
                        logger.exception("Report job %s failed", job_id)
    finally:
        await redis.aclose()


async def ensure_consumer_group(redis: Redis) -> None:
    try:
        await redis.xgroup_create(STREAM_NAME, GROUP_NAME, id="0", mkstream=True)
    except ResponseError as exc:
        if "BUSYGROUP" not in str(exc):
            raise

