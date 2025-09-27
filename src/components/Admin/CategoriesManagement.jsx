import React, { useState, useEffect } from "react";

function CategoriesManagement({ token }) {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ id: null, name: "", description: "" });
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  // Получить все категории
  const fetchCategories = async () => {
    setLoading(true);
    try {
      const response = await fetch("http://localhost:5000/api/categories");
      const data = await response.json();
      setCategories(data);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  // Обработка изменений формы
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // Создать или обновить категорию
  const handleSubmit = async (e) => {
    e.preventDefault();
    const method = isEditing ? "PUT" : "POST";
    const url = isEditing
      ? `http://localhost:5000/api/categories/${form.id}`
      : "http://localhost:5000/api/categories";

    await fetch(url, {
      method: method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ name: form.name, description: form.description }),
    });

    await fetchCategories();
    setForm({ id: null, name: "", description: "" });
    setIsEditing(false);
  };

  // Редактировать категорию
  const handleEdit = (category) => {
    setForm(category);
    setIsEditing(true);
  };

  // Удалить категорию
  const handleDelete = async (id) => {
    // if (window.confirm('Удалить эту категорию?')) {
    //   await fetch(`http://localhost:5000/api/categories/${id}`, { method: 'DELETE' });
    //   fetchCategories();
    // }

    const confirmDelete = window.confirm(
      "Вы уверены, что хотите удалить эту категорию?"
    );
    if (!confirmDelete) return;

    setLoading(true);
    fetch(`http://localhost:5000/api/categories/${id}`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ name: form.name, description: form.description }),
    })
      .then((response) => {
        if (response.ok) {
          setMessage("Категория успешно удалена.");
        } else {
          throw new Error("Ошибка при удалении категории.");
        }
      })
      .catch((error) => {
        setMessage(error.message);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  return (
    <div className="categories-container">
      <h2>Управление категориями</h2>

      <form className="category-form" onSubmit={handleSubmit}>
        <input
          className="form-input"
          name="name"
          placeholder="Название категории"
          value={form.name}
          onChange={handleChange}
          required
        />
        <textarea
          className="form-textarea"
          name="description"
          placeholder="Описание"
          value={form.description}
          onChange={handleChange}
        />
        <div className="buttons-group">
          <button className="btn-primary" type="submit">
            {isEditing ? "Обновить" : "Добавить"}
          </button>
          {isEditing && (
            <button
              className="btn-secondary"
              type="button"
              onClick={() => {
                setForm({ id: null, name: "", description: "" });
                setIsEditing(false);
              }}
            >
              Отмена
            </button>
          )}
        </div>
      </form>

      {loading ? (
        <p>Загрузка...</p>
      ) : (
        <ul className="categories-list">
          {categories.map((category) => (
            <li key={category.id} className="category-item">
              <h3>{category.name}</h3>
              <p>{category.description}</p>
              <div className="category-buttons">
                <button
                  className="btn-edit"
                  onClick={() => handleEdit(category)}
                >
                  Редактировать
                </button>
                <button
                  className="btn-delete"
                  onClick={() => handleDelete(category.id)}
                >
                  Удалить
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default CategoriesManagement;
