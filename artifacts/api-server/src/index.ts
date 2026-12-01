import { createServer } from "node:http";
import { Server as IOServer } from "socket.io";
import app from "./app";
import { logger } from "./lib/logger";
import { setIO, getIO } from "./lib/socket";
import { checkStale } from "./lib/waterState";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

const httpServer = createServer(app);
const io = new IOServer(httpServer, {
  cors: { origin: "*" },
});
setIO(io);

httpServer.listen(port, (err?: Error) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");
});

// Periodically detect when the sensor has stopped sending updates and
// broadcast a "Not Available" reading so open dashboards don't keep
// showing a stale last-known value.
setInterval(() => {
  const stale = checkStale();
  if (stale) {
    const activeIO = getIO();
    if (activeIO) {
      activeIO.emit("waterUpdate", stale);
    }
  }
}, 5_000);
