import logging

from neo4j import AsyncGraphDatabase
from config import settings

logger = logging.getLogger(__name__)

driver = None


async def connect_neo4j():
    global driver
    driver = AsyncGraphDatabase.driver(
        settings.NEO4J_URI,
        auth=(settings.NEO4J_USER, settings.NEO4J_PASSWORD.get_secret_value()),
        max_connection_pool_size=20,
        connection_acquisition_timeout=10,
    )
    # Verify connectivity
    async with driver.session() as session:
        await session.run("RETURN 1")
    logger.info("Connected to Neo4j")


async def close_neo4j():
    global driver
    if driver:
        await driver.close()
        logger.info("Neo4j connection closed")


def get_driver():
    return driver
