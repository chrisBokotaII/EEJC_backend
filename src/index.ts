// src/server.ts
import express, { Request, Response, NextFunction } from "express";
import mongoose, { Document, Schema } from "mongoose";
import dotenv from "dotenv";
import cors from "cors";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Database Connection
const MONGODB_URI = process.env.MONGODB_URI!;
if (!MONGODB_URI) {
  console.error("❌ MONGODB_URI not defined in .env");
  process.exit(1);
}

mongoose
  .connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 })
  .then(() => console.log("✅ Connected to MongoDB"))
  .catch((err) => {
    console.error("❌ MongoDB connection error:", err.message);
    process.exit(1);
  });

// -------------------
// Schemas & Models
// -------------------

interface IEvent extends Document {
  title: string;
  date: string;
  time: string;
  location: string;
  desc: string;
  image: string;
  type: "general" | "youth" | "family";
  createdAt: Date;
}

const eventSchema = new Schema<IEvent>({
  title: { type: String, required: true },
  date: { type: String, required: true },
  time: { type: String, required: true },
  location: { type: String, required: true },
  desc: { type: String, required: true },
  image: { type: String, required: true },
  type: { type: String, enum: ["general", "youth", "family"], default: "general" },
  createdAt: { type: Date, default: Date.now },
});

const Event = mongoose.model<IEvent>("Event", eventSchema);

interface IGallery extends Document {
  url: string;
  caption?: string;
  createdAt: Date;
}

const gallerySchema = new Schema<IGallery>({
  url: { type: String, required: true },
  caption: String,
  createdAt: { type: Date, default: Date.now },
});

const Gallery = mongoose.model<IGallery>("Gallery", gallerySchema);

interface IMessage extends Document {
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: Date;
}

const messageSchema = new Schema<IMessage>({
  name: { type: String, required: true },
  email: { type: String, required: true },
  subject: { type: String, required: true },
  message: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

const Message = mongoose.model<IMessage>("Message", messageSchema);

interface ISubscriber extends Document {
  email: string;
  createdAt: Date;
}

const subscriberSchema = new Schema<ISubscriber>({
  email: { type: String, required: true, unique: true },
  createdAt: { type: Date, default: Date.now },
});

const Subscriber = mongoose.model<ISubscriber>("Subscriber", subscriberSchema);

// -------------------
// Auth Middleware
// -------------------

const ADMIN_PASSWORD = (process.env.ADMIN_PASSWORD || "admin123").trim();

const authenticate = (req: Request, res: Response, next: NextFunction) => {
  if (req.headers.authorization === `Bearer ${ADMIN_PASSWORD}`) return next();
  res.status(401).json({ error: "Unauthorized" });
};

// -------------------
// Routes
// -------------------

// Health check
app.get("/api/health", (_req: Request, res: Response) => {
  res.json({
    status: "ok",
    database: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
    env: process.env.NODE_ENV,
  });
});

// Login
app.post("/api/login", (req: Request, res: Response) => {
  const { password } = req.body;
  if ((password || "").trim() === ADMIN_PASSWORD) {
    res.json({ token: ADMIN_PASSWORD });
  } else {
    res.status(401).json({ error: "Invalid password" });
  }
});

// -------------------
// Event routes
// -------------------

app.get("/api/events", async (_req: Request, res: Response) => {
  const events = await Event.find().sort({ createdAt: -1 });
  res.json(events);
});

app.post("/api/events", authenticate, async (req: Request, res: Response) => {
  const event = await Event.create(req.body);
  res.status(201).json(event);
});

app.put("/api/events/:id", authenticate, async (req: Request, res: Response) => {
  const updated = await Event.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!updated) return res.status(404).json({ error: "Event not found" });
  res.json(updated);
});

app.delete("/api/events/:id", authenticate, async (req: Request, res: Response) => {
  await Event.findByIdAndDelete(req.params.id);
  res.json({ message: "Deleted" });
});

// -------------------
// Gallery routes
// -------------------

app.get("/api/gallery", async (_req: Request, res: Response) => {
  res.json(await Gallery.find().sort({ createdAt: -1 }));
});

app.post("/api/gallery", authenticate, async (req: Request, res: Response) => {
  const gallery = await Gallery.create(req.body);
  res.status(201).json(gallery);
});

app.put("/api/gallery/:id", authenticate, async (req: Request, res: Response) => {
  const updated = await Gallery.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!updated) return res.status(404).json({ error: "Gallery item not found" });
  res.json(updated);
});

app.delete("/api/gallery/:id", authenticate, async (req: Request, res: Response) => {
  await Gallery.findByIdAndDelete(req.params.id);
  res.json({ message: "Deleted" });
});

// -------------------
// Message routes
// -------------------

app.get("/api/messages", authenticate, async (_req: Request, res: Response) => {
  res.json(await Message.find().sort({ createdAt: -1 }));
});

app.post("/api/messages", async (req: Request, res: Response) => {
  const message = await Message.create(req.body);
  res.status(201).json(message);
});

app.delete("/api/messages/:id", authenticate, async (req: Request, res: Response) => {
  await Message.findByIdAndDelete(req.params.id);
  res.json({ message: "Deleted" });
});

// -------------------
// Subscriber routes
// -------------------

app.get("/api/subscribers", authenticate, async (_req: Request, res: Response) => {
  res.json(await Subscriber.find().sort({ createdAt: -1 }));
});

app.post("/api/subscribers", async (req: Request, res: Response) => {
  const exists = await Subscriber.findOne({ email: req.body.email });
  if (exists) return res.status(400).json({ error: "Already subscribed" });
  const subscriber = await Subscriber.create(req.body);
  res.status(201).json(subscriber);
});

app.delete("/api/subscribers/:id", authenticate, async (req: Request, res: Response) => {
  await Subscriber.findByIdAndDelete(req.params.id);
  res.json({ message: "Deleted" });
});

// -------------------
// Start server
// -------------------

app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));

export default app;