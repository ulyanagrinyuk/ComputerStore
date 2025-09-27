import React, { useState, useEffect } from "react";

const AdminProducts = ({ token }) => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategoryId, setFilterCategoryId] = useState("");
  const [selectedProductIds, setSelectedProductIds] = useState([]);
  const [discountToApply, setDiscountToApply] = useState("");

  // Загружаем количество из localStorage
  const [productQuantities, setProductQuantities] = useState(() => {
    const savedQuantities = localStorage.getItem("productQuantities");
    return savedQuantities ? JSON.parse(savedQuantities) : {};
  });

  // В форме добавляем/редактируем поле quantity
  const [formData, setFormData] = useState({
    id: null,
    name: "",
    description: "",
    price: "",
    discount_percentage: "",
    category_id: "",
    imageUrl: "",
  });
  const [isEditing, setIsEditing] = useState(false);

  // Восстановить formData из localStorage при монтировании
  useEffect(() => {
    const saved = localStorage.getItem("productFormData");
    if (saved) {
      setFormData({ ...JSON.parse(saved) });
    }
  }, []);

  // Сохраняем formData в localStorage при изменении
  useEffect(() => {
    localStorage.setItem("productFormData", JSON.stringify(formData));
  }, [formData]);

  // Загружаем список продуктов и категорий
  useEffect(() => {
    fetch("http://localhost:5000/api/products")
      .then((res) => res.json())
      .then((data) => setProducts(data));
    fetch("http://localhost:5000/api/categories")
      .then((res) => res.json())
      .then((data) => setCategories(data));
  }, []);

  // Получить количество для продукта
  const getQuantity = (productId) => {
    return productQuantities[productId] || 0;
  };

  // Обновить количество для продукта
  const handleQuantityChange = (productId, value) => {
    const qty = parseInt(value) || 1;
    setProductQuantities((prev) => {
      const newQuantities = { ...prev, [productId]: qty };
      localStorage.setItem("productQuantities", JSON.stringify(newQuantities));
      return newQuantities;
    });
  };

  // Фильтр товаров
  const filteredProducts = products.filter((p) => {
    const matchesSearch = p.name
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    const matchesCategory = filterCategoryId
      ? p.category_id === filterCategoryId
      : true;
    return matchesSearch && matchesCategory;
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newProduct = {
      ...formData,
      image_url: formData.imageUrl,
    };

    if (isEditing) {
      await fetch(`http://localhost:5000/api/products/${formData.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newProduct),
      });
    } else {
      await fetch("http://localhost:5000/api/products", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newProduct),
      });
    }
    const res = await fetch("http://localhost:5000/api/products");
    const productsData = await res.json();
    setProducts(productsData);
    resetForm();
  };

  const resetForm = () => {
    setFormData({
      id: null,
      name: "",
      description: "",
      price: "",
      discount_percentage: "",
      category_id: "",
      imageUrl: "",
    });
    setIsEditing(false);
  };

  const handleEdit = (product) => {
    setFormData({
      id: product.id,
      name: product.name,
      description: product.description,
      price: product.price,
      discount_percentage: product.discount_percentage,
      category_id: product.category_id,
      imageUrl: product.image_url || "",
    });
    setIsEditing(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Вы уверены, что хотите удалить этот продукт?")) return;
    setLoading(true);
    await fetch(`http://localhost:5000/api/products/${id}`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });
    const res = await fetch("http://localhost:5000/api/products");
    const data = await res.json();
    setProducts(data);
    // Удаляем количество из localStorage
    setProductQuantities((prev) => {
      const newQuantities = { ...prev };
      delete newQuantities[id];
      localStorage.setItem("productQuantities", JSON.stringify(newQuantities));
      return newQuantities;
    });
    setLoading(false);
  };

  const handleSelectProduct = (id, checked) => {
    setSelectedProductIds((prev) => {
      if (checked) {
        return [...prev, id];
      } else {
        return prev.filter((pid) => pid !== id);
      }
    });
  };

  const applyDiscountToSelected = async () => {
    if (!discountToApply || isNaN(parseFloat(discountToApply))) {
      alert("Введите корректный процент скидки");
      return;
    }
    for (const id of selectedProductIds) {
      const product = products.find((p) => p.id === id);
      if (product) {
        await fetch(`http://localhost:5000/api/products/${id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            ...product,
            discount_percentage: discountToApply,
          }),
        });
      }
    }
    const res = await fetch("http://localhost:5000/api/products");
    const productsData = await res.json();
    setProducts(productsData);
    setSelectedProductIds([]);
    setDiscountToApply("");
  };

  return (
    <div className="container-search">
      <h1>Управление товарами</h1>
      {/* Поиск и фильтр */}
      <div>
        <input
          style={{
            marginTop: 10,
            width: "10%",
            padding: 10,
            backgroundColor: "#ffffffff",
            color: "#1d1d1dff",
          }}
          type="text"
          placeholder="Поиск по названию..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* Форма */}
      <form onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Название"
          name="name"
          value={formData.name}
          onChange={handleChange}
          required
        />
        <textarea
          placeholder="Описание"
          name="description"
          value={formData.description}
          onChange={handleChange}
        />
        <input
          type="number"
          step="0.01"
          placeholder="Цена"
          name="price"
          value={formData.price}
          onChange={handleChange}
          required
        />
        <input
          type="number"
          step="0.01"
          placeholder="Скидка %"
          name="discount_percentage"
          value={formData.discount_percentage}
          onChange={handleChange}
        />
        <select
          name="category_id"
          value={formData.category_id}
          onChange={handleChange}
          required
        >
          <option value="">Выберите категорию</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <input
          type="number"
          min="1"
          placeholder="Количество"
          value={getQuantity(formData.id || "new")}
          onChange={(e) =>
            handleQuantityChange(formData.id || "new", e.target.value)
          }
          required
        />

        {/* Ввод URL изображения */}
        <input
          type="text"
          placeholder="Изображение"
          name="imageUrl"
          value={formData.imageUrl}
          onChange={handleChange}
          style={{ marginBottom: 10 }}
        />

        <button type="submit">{isEditing ? "Обновить" : "Добавить"}</button>
        {isEditing && (
          <button type="button" onClick={resetForm}>
            Отмена
          </button>
        )}
      </form>

      {/* Панель для применения скидки */}
      {selectedProductIds.length > 0 && (
        <div>
          <h4>Выбрано товаров: {selectedProductIds.length}</h4>
          <input
            type="number"
            step="0.01"
            placeholder="Процент скидки"
            value={discountToApply}
            onChange={(e) => setDiscountToApply(e.target.value)}
            style={{ marginRight: 10 }}
          />
          <button onClick={applyDiscountToSelected}>Применить скидку</button>
        </div>
      )}

      {/* Таблица */}
      <table>
        <thead>
          <tr>
            <th></th>
            <th>ID</th>
            <th>Изображение</th>
            <th>Название</th>
            <th>Описание</th>
            <th>Цена</th>
            <th>Скидка %</th>
            <th>Итоговая цена</th>
            <th>Кол-во</th>
            <th>Категория</th>
            <th>Действия</th>
          </tr>
        </thead>
        <tbody>
          {filteredProducts.map((p) => {
            const finalPrice = (() => {
              const price = parseFloat(p.price);
              const discount_percentage = parseFloat(p.discount_percentage);
              if (isNaN(price)) return "";
              if (isNaN(discount_percentage) || discount_percentage === 0)
                return price;
              return price - (price * discount_percentage) / 100;
            })();

            const isSelected = selectedProductIds.includes(p.id);

            return (
              <tr key={p.id}>
                <td>
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={(e) =>
                      handleSelectProduct(p.id, e.target.checked)
                    }
                  />
                </td>
                <td>{p.id}</td>
                <td>
                  {p.image_url && (
                    <div>
                      <img
                        src={p.image_url}
                        alt={p.name}
                        width={100}
                        style={{ objectFit: "cover" }}
                      />
                    </div>
                  )}
                </td>
                <td>{p.name}</td>
                <td>{p.description}</td>
                <td>{p.price}</td>
                <td>{p.discount_percentage}</td>
                <td>{finalPrice}</td>
                {/* Показываем и меняем количество */}
                <td>
                  <input
                    type="number"
                    min="1"
                    value={getQuantity(p.id)}
                    onChange={(e) => handleQuantityChange(p.id, e.target.value)}
                  />
                </td>
                <td>{p.category_name}</td>
                <td>
                  <button onClick={() => handleEdit(p)}>Редактировать</button>
                  <button onClick={() => handleDelete(p.id)}>Удалить</button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default AdminProducts;
