import logging

from motor.motor_asyncio import AsyncIOMotorClient
from config import settings

logger = logging.getLogger(__name__)

client: AsyncIOMotorClient = None
db = None


async def connect_mongodb():
    global client, db
    client = AsyncIOMotorClient(
        settings.MONGODB_URL.get_secret_value(),
        serverSelectionTimeoutMS=5000,
        maxPoolSize=20,
    )
    db = client[settings.MONGODB_DB_NAME]
    # Create indexes
    await db.programs.create_index([("name", "text"), ("description", "text")])
    await db.learners.create_index("email", unique=True)
    logger.info("Connected to MongoDB: %s", settings.MONGODB_DB_NAME)


async def close_mongodb():
    global client
    if client:
        client.close()
        logger.info("MongoDB connection closed")


def get_db():
    return db
