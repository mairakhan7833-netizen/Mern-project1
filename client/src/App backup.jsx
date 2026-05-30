import { useState, useEffect } from "react";
import axios from "axios";

function App() {
  const [text, setText] = useState("");
  const [todos, setTodos] = useState([]);

  const addTodo = async () => {
    await axios.post("http://localhost:5000/add-todo", {
      text: text,
    });

    setText("");
    getTodos();
  };

  const getTodos = async () => {
    const result = await axios.get("http://localhost:5000/todos");
    setTodos(result.data);
  };

  const deleteTodo = async (id) => {
    await axios.delete(`http://localhost:5000/delete/${id}`);
    getTodos();
  };
  const updateTodo = async (id) => {
  const newText = prompt("Enter new task");

  if (!newText) return;

  await axios.put(`http://localhost:5000/update/${id}`, {
    text: newText,
  });

  getTodos();
};

  useEffect(() => {
    getTodos();
  }, []);

  return (
    <div>
      <h1>Todo App</h1>

      <input
        type="text"
        placeholder="Enter a task"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />

      <button onClick={addTodo}>Add Todo</button>

      <hr />

      {todos.map((todo) => (
        <div key={todo._id}>
          <p>{todo.text}</p>

          
<button onClick={() => updateTodo(todo._id)}>
  Edit
</button>

<button onClick={() => deleteTodo(todo._id)}>
  Delete
</button>
        </div>
      ))}
    </div>
  );
}

export default App;