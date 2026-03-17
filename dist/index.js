"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// src/server.ts
const express_1 = __importDefault(require("express"));
const mongoose_1 = __importStar(require("mongoose"));
const dotenv_1 = __importDefault(require("dotenv"));
const cors_1 = __importDefault(require("cors"));
dotenv_1.default.config();
const app = (0, express_1.default)();
const PORT = process.env.PORT || 5000;
app.use((0, cors_1.default)());
app.use(express_1.default.json());
// Database Connection
const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
    console.error("❌ MONGODB_URI not defined in .env");
    process.exit(1);
}
mongoose_1.default
    .connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 })
    .then(() => console.log("✅ Connected to MongoDB"))
    .catch((err) => {
    console.error("❌ MongoDB connection error:", err.message);
    process.exit(1);
});
const eventSchema = new mongoose_1.Schema({
    title: { type: String, required: true },
    date: { type: String, required: true },
    time: { type: String, required: true },
    location: { type: String, required: true },
    desc: { type: String, required: true },
    image: { type: String, required: true },
    type: { type: String, enum: ["general", "youth", "family"], default: "general" },
    createdAt: { type: Date, default: Date.now },
});
const Event = mongoose_1.default.model("Event", eventSchema);
const gallerySchema = new mongoose_1.Schema({
    url: { type: String, required: true },
    caption: String,
    createdAt: { type: Date, default: Date.now },
});
const Gallery = mongoose_1.default.model("Gallery", gallerySchema);
const messageSchema = new mongoose_1.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true },
    subject: { type: String, required: true },
    message: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
});
const Message = mongoose_1.default.model("Message", messageSchema);
const subscriberSchema = new mongoose_1.Schema({
    email: { type: String, required: true, unique: true },
    createdAt: { type: Date, default: Date.now },
});
const Subscriber = mongoose_1.default.model("Subscriber", subscriberSchema);
// -------------------
// Auth Middleware
// -------------------
const ADMIN_PASSWORD = (process.env.ADMIN_PASSWORD || "admin123").trim();
const authenticate = (req, res, next) => {
    if (req.headers.authorization === `Bearer ${ADMIN_PASSWORD}`)
        return next();
    res.status(401).json({ error: "Unauthorized" });
};
// -------------------
// Routes
// -------------------
// Health check
app.get("/api/health", (_req, res) => {
    res.json({
        status: "ok",
        database: mongoose_1.default.connection.readyState === 1 ? "connected" : "disconnected",
        env: process.env.NODE_ENV,
    });
});
// Login
app.post("/api/login", (req, res) => {
    const { password } = req.body;
    if ((password || "").trim() === ADMIN_PASSWORD) {
        res.json({ token: ADMIN_PASSWORD });
    }
    else {
        res.status(401).json({ error: "Invalid password" });
    }
});
// -------------------
// Event routes
// -------------------
app.get("/api/events", async (_req, res) => {
    const events = await Event.find().sort({ createdAt: -1 });
    res.json(events);
});
app.post("/api/events", authenticate, async (req, res) => {
    const event = await Event.create(req.body);
    res.status(201).json(event);
});
app.put("/api/events/:id", authenticate, async (req, res) => {
    const updated = await Event.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated)
        return res.status(404).json({ error: "Event not found" });
    res.json(updated);
});
app.delete("/api/events/:id", authenticate, async (req, res) => {
    await Event.findByIdAndDelete(req.params.id);
    res.json({ message: "Deleted" });
});
// -------------------
// Gallery routes
// -------------------
app.get("/api/gallery", async (_req, res) => {
    res.json(await Gallery.find().sort({ createdAt: -1 }));
});
app.post("/api/gallery", authenticate, async (req, res) => {
    const gallery = await Gallery.create(req.body);
    res.status(201).json(gallery);
});
app.put("/api/gallery/:id", authenticate, async (req, res) => {
    const updated = await Gallery.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated)
        return res.status(404).json({ error: "Gallery item not found" });
    res.json(updated);
});
app.delete("/api/gallery/:id", authenticate, async (req, res) => {
    await Gallery.findByIdAndDelete(req.params.id);
    res.json({ message: "Deleted" });
});
// -------------------
// Message routes
// -------------------
app.get("/api/messages", authenticate, async (_req, res) => {
    res.json(await Message.find().sort({ createdAt: -1 }));
});
app.post("/api/messages", async (req, res) => {
    const message = await Message.create(req.body);
    res.status(201).json(message);
});
app.delete("/api/messages/:id", authenticate, async (req, res) => {
    await Message.findByIdAndDelete(req.params.id);
    res.json({ message: "Deleted" });
});
// -------------------
// Subscriber routes
// -------------------
app.get("/api/subscribers", authenticate, async (_req, res) => {
    res.json(await Subscriber.find().sort({ createdAt: -1 }));
});
app.post("/api/subscribers", async (req, res) => {
    const exists = await Subscriber.findOne({ email: req.body.email });
    if (exists)
        return res.status(400).json({ error: "Already subscribed" });
    const subscriber = await Subscriber.create(req.body);
    res.status(201).json(subscriber);
});
app.delete("/api/subscribers/:id", authenticate, async (req, res) => {
    await Subscriber.findByIdAndDelete(req.params.id);
    res.json({ message: "Deleted" });
});
// -------------------
// Start server
// -------------------
app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
exports.default = app;
