const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const Todo = require("./models/Todo"); // ✅ correct import

const app = express();

console.log("Server starting...");

app.use(cors());
app.use(express.json());
// MongoDB connection
mongoose.connect("mongodb://127.0.0.1:27017/mernDB")
  .then(() => console.log("MongoDB Connected"))
  .catch(err => console.log(err));

// test route
app.get("/", (req, res) => {
  res.send("Backend working");
});

// ✅ Add todo API
app.post("/add-todo", async (req, res) => {
  const { text } = req.body;

  const newTodo = new Todo({ text });
  await newTodo.save();

  res.send("Todo added");
});
// ✅ Get all todos
app.get("/todos", async (req, res) => {
  const todos = await Todo.find();
  res.json(todos);
});
// ✅ Delete todo
app.delete("/delete/:id", async (req, res) => {
  const { id } = req.params;

  await Todo.findByIdAndDelete(id);

  res.send("Todo deleted");
});
// ✅ Update todo
app.put("/update/:id", async (req, res) => {
  const { id } = req.params;
  const { text } = req.body;

  await Todo.findByIdAndUpdate(id, { text });

  res.send("Todo updated");
});
// ✅ Start server (ONLY once)
app.listen(5000, () => {
  console.log("Server running on port 5000");
});
