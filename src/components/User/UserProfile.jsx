import React, { useState, useEffect } from "react";

// Компонент звездочек
const StarRating = ({ rating, onRatingChange, productId }) => {
  const stars = [1, 2, 3, 4, 5];
  const handleStarClick = (star) => {
    onRatingChange(star);
    const storedRatings = JSON.parse(localStorage.getItem("productRatings")) || {};
    storedRatings[productId] = star;
    localStorage.setItem("productRatings", JSON.stringify(storedRatings));
  };
  return (
    <div style={{ display: "flex", cursor: "pointer" }}>
      {stars.map((star) => (
        <div
          key={star}
          onClick={() => handleStarClick(star)}
          style={{
            fontSize: "1.5em",
            color: star <= rating ? "gold" : "#ccc",
            marginRight: 5,
          }}
        >
          ★
        </div>
      ))}
    </div>
  );
};

// Компонент для добавления отзыва
const ReviewForm = ({ productId, onReviewAdded, token }) => {
  const [comment, setComment] = useState("");
  const [rating, setRating] = useState(0);

  const handleSubmit = () => {
    if (rating === 0 || comment.trim() === "") {
      alert("Пожалуйста, поставьте оценку и напишите комментарий");
      return;
    }
    fetch("http://localhost:5000/api/reviews", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        product_id: productId,
        rating: rating,
        comment: comment,
      }),
    })
      .then(res => res.json())
      .then(() => {
        setComment("");
        setRating(0);
        onReviewAdded(); // Обновляем список отзывов
      });
  };

  return (
    <div style={{ marginTop: 20, border: "1px solid #ccc", padding: 10, borderRadius: 5 }}>
      <h4>Добавить отзыв</h4>
      <div style={{ marginBottom: 10 }}>
        <strong>Оценка: </strong>
        <StarRating rating={rating} onRatingChange={setRating} productId={productId} />
      </div>
      <div style={{ marginBottom: 10 }}>
        <textarea
          rows={3}
          placeholder="Ваш комментарий..."
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          style={{ width: "100%", padding: 8 }}
        />
      </div>
      <button onClick={handleSubmit}>Отправить отзыв</button>
    </div>
  );
};

function UserProfile({ token }) {
  const [page, setPage] = useState("catalog");
  const [user, setUser] = useState(null);
  const [categories, setCategories] = useState([]);
  const [fullProducts, setFullProducts] = useState([]);
  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [reviews, setReviews] = useState({}); // Отзывы для товаров

  // Инициализация корзины
  const [cart, setCart] = useState(() => {
    const saved = localStorage.getItem("cart");
    return saved ? JSON.parse(saved) : [];
  });

  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState(null);
  const [discountFilter, setDiscountFilter] = useState(false);
  const [orderData, setOrderData] = useState({
    deliveryMethod: "courier",
    paymentMethod: "card",
    address: "",
    name: "",
    phone: "",
  });
  const [confirmation, setConfirmation] = useState(null);

  // Для рейтингов
  const [productRatings, setProductRatings] = useState({});

  // Загрузка данных пользователя
  useEffect(() => {
    fetch("http://localhost:5000/api/auth/me", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    })
      .then(res => res.json())
      .then(data => setUser(data));
  }, []);

  // Загрузка товаров
  useEffect(() => {
    fetch("http://localhost:5000/api/products")
      .then(res => res.json())
      .then(data => {
        const dataWithQty = data.map(p => ({ ...p, initial_quantity: p.initial_quantity || 0 }));
        setFullProducts(dataWithQty);
        setProducts(dataWithQty);
      });
  }, []);

  // Загрузка категорий
  useEffect(() => {
    fetch("http://localhost:5000/api/categories")
      .then(res => res.json())
      .then(data => setCategories(data));
  }, []);

  // Фильтрация товаров
  useEffect(() => {
    let filtered = fullProducts;
    if (categoryId !== null) filtered = filtered.filter(p => p.category_id === categoryId);
    if (search) filtered = filtered.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));
    if (discountFilter) filtered = filtered.filter(p => p.discount_percentage > 0);
    setProducts(filtered);
  }, [categoryId, search, discountFilter, fullProducts]);

  // Количество товаров в корзине
  const productQuantities = cart.reduce((acc, item) => {
    acc[item.id] = item.quantity;
    return acc;
  }, {});

  // Обновление localStorage при изменении корзины
  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(cart));
  }, [cart]);

  // Загрузка рейтингов
  useEffect(() => {
    const storedRatings = JSON.parse(localStorage.getItem("productRatings")) || {};
    setProductRatings(storedRatings);
  }, []);

  const addToCart = (product) => {
    setCart(prev => {
      const exist = prev.find(p => p.id === product.id);
      if (exist) {
        const newQty = exist.quantity + 1;
        return prev.map(p => p.id === product.id ? { ...p, quantity: newQty } : p);
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const changeQuantity = (id, delta) => {
    setCart(prev => {
      return prev.map(p => p.id === id ? { ...p, quantity: Math.max(1, p.quantity + delta) } : p);
    });
  };

  const getQuantityInCart = (productId) => {
    return productQuantities[productId] || 0;
  };

  const removeFromCart = (id) => {
    setCart(prev => prev.filter(p => p.id !== id));
  };

  const getRemainingQuantity = (product) => {
    const qty = product.initial_quantity || 0;
    const inCartQty = getQuantityInCart(product.id);
    return qty + inCartQty;
  };

  const totalItemsCount = () => cart.reduce((sum, p) => sum + p.quantity, 0);

  const handleOrderSubmit = () => {
    if (!orderData.name || !orderData.phone || !orderData.address) {
      alert("Пожалуйста, заполните имя, телефон и адрес/пункт выдачи");
      return;
    }
    // Обновляем количество товара
    cart.forEach(item => {
      const product = fullProducts.find(p => p.id === item.id);
      if (product) {
        const newQty = (product.initial_quantity || 0) - item.quantity;
        updateProductQuantity(product.id, newQty);
      }
    });
    // Отправка заказа
    fetch("http://localhost:5000/api/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        deliveryMethod: orderData.deliveryMethod,
        paymentMethod: orderData.paymentMethod,
        address: orderData.address,
        name: orderData.name,
        phone: orderData.phone,
        items: cart,
        totalPrice: getPriceWithDiscounts(cart),
      }),
    }).then(() => {
      setConfirmation(`Заказ успешно отправлен! Подтверждение отправлено на номер: ${orderData.phone}`);
      setPage("catalog");
    });
  };

  const updateProductQuantity = (productId, newQuantity) => {
    setFullProducts(prev => prev.map(p => p.id === productId ? { ...p, initial_quantity: newQuantity } : p));
    fetch(`http://localhost:5000/api/products/${productId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ initial_quantity: newQuantity }),
    });
  };

  const getPriceWithDiscount = (product) =>
    product.price * (1 - product.discount_percentage / 100);
  const getPriceWithDiscounts = (cartItems) =>
    cartItems.reduce((sum, p) => sum + getPriceWithDiscount(p) * p.quantity, 0);

  // ==================== Отзывы ====================
  const [productReviews, setProductReviews] = useState([]);

  const loadReviews = () => {
    if (selectedProduct) {
      fetch(`http://localhost:5000/api/reviews/product/:productId`)
        .then(res => res.json())
        .then(data => setProductReviews(data));
    }
  };

  // Загрузка отзывов при открытии страницы товара
  useEffect(() => {
    if (selectedProduct) {
      loadReviews();
    }
  }, [selectedProduct]);

  // Обработчик установки рейтинга
  const setRating = (productId, rating) => {
    setProductRatings(prev => {
      const newRatings = { ...prev, [productId]: rating };
      localStorage.setItem("productRatings", JSON.stringify(newRatings));
      return newRatings;
    });
    setProducts(prev => prev.map(p => p.id === productId ? { ...p, rating } : p));
  };

  return (
    <div style={{ padding: 20, fontFamily: "Arial" }}>
      <h1>Магазин</h1>
      {/* Навигация */}
      <nav style={{ marginBottom: 20, display: "flex" }}>
        <button onClick={() => setPage("user")}>Профиль</button>
        <button onClick={() => setPage("catalog")}>Каталог</button>
        <button onClick={() => setPage("cart")}>Корзина ({totalItemsCount()})</button>
        <button onClick={() => setPage("order")}>Оформить заказ</button>
      </nav>

      {/* Профиль */}
      {page === "user" && (
        <div>
          <h2>Пользователь</h2>
          {user ? (
            <>
              <p>Имя: {user.name}</p>
              <p>Email: {user.email}</p>
            </>
          ) : (
            <p>Загрузка...</p>
          )}
        </div>
      )}

      {/* Каталог */}
      {page === "catalog" && (
        <div>
          <h2>Каталог</h2>
          {/* Категории */}
          <div style={{ marginBottom: 10 }}>
            <button onClick={() => { setCategoryId(null); setSearch(""); }}>Все категории</button>
            {categories.map((c) => (
              <button
                key={c.id}
                onClick={() => setCategoryId(c.id)}
                style={{
                  fontWeight: categoryId === c.id ? "bold" : "normal",
                  marginLeft: 5,
                }}
              >
                {c.name}
              </button>
            ))}
          </div>
          {/* Поиск и фильтр скидок */}
          <div style={{ marginBottom: 10 }}>
            <input
              placeholder="Поиск"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <label style={{ marginLeft: 10 }}>
              <input
                type="checkbox"
                checked={discountFilter}
                onChange={(e) => setDiscountFilter(e.target.checked)}
              />{" "}
              Скидки
            </label>
          </div>
          {/* Карточки товаров */}
          <div style={{ display: "flex", flexDirection: "column" }}>
            {products.map((p) => (
              <div
                key={p.id}
                style={{
                  border: "2px solid #444",
                  margin: 20,
                  padding: 20,
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  borderRadius: 10,
                  boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
                }}
              >
                <img
                  src={p.image_url}
                  alt={p.name}
                  style={{
                    maxWidth: 600,
                    height: 200,
                    objectFit: "cover",
                    marginRight: 30,
                    borderRadius: 10,
                  }}
                />
                <div>
                  <h3 style={{ fontSize: "1.6em", marginBottom: 10 }}>{p.name}</h3>
                  <p style={{ fontSize: "1.2em" }}>
                    Цена: {getPriceWithDiscount(p)}{" "}
                    {p.discount_percentage > 0 && (
                      <span style={{ textDecoration: "line-through", marginLeft: 5 }}>
                        {p.price}
                      </span>
                    )}
                  </p>
                  {p.discount_percentage > 0 && (
                    <p style={{ fontSize: "1.2em" }}>Скидка: {p.discount_percentage}%</p>
                  )}
                  {/* Звездочки */}
                  <div style={{ display: "flex", alignItems: "center" }}>
                    <StarRating
                      rating={productRatings[p.id] || 0}
                      onRatingChange={(star) => setRating(p.id, star)}
                      productId={p.id}
                    />
                  </div>
                  <button
                    onClick={() => {
                      setSelectedProduct(p);
                      setPage("product");
                    }}
                    style={{ marginRight: 10, padding: "10px 20px" }}
                  >
                    Подробнее
                  </button>
                  <button
                    onClick={() => addToCart(p)}
                    style={{ padding: "10px 20px" }}
                  >
                    В корзину
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Страница товара */}
      {page === "product" && selectedProduct && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            backgroundColor: "rgba(0,0,0,0.5)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <div
            style={{
              backgroundColor: "#fff",
              padding: 20,
              maxHeight: "90vh",
              overflowY: "auto",
              width: "80%",
            }}
          >
            <button onClick={() => setPage("catalog")}>Назад</button>
            <h2>{selectedProduct.name}</h2>
            <img
              src={selectedProduct.image_url}
              alt={selectedProduct.name}
              style={{ maxWidth: "100%", maxHeight: 300, borderRadius: 10 }}
            />
            <p>{selectedProduct.description}</p>
            <p>
              Цена: {getPriceWithDiscount(selectedProduct).toFixed(2)}{" "}
              {selectedProduct.discount_percentage > 0 && (
                <span style={{ textDecoration: "line-through", marginLeft: 5 }}>
                  {selectedProduct.price}
                </span>
              )}
            </p>
            <p >Скидка: {selectedProduct.discount_percentage}%</p>
            {/* В корзину */}
            <button
              onClick={() => addToCart(selectedProduct)}
              style={{ padding: "10px 20px" }}
            >
              В корзину
            </button>
            {/* Отзывы */}
            <h3>Отзывы</h3>
            {productReviews.length === 0 ? (
              <p>Нет отзывов</p>
            ) : (
              productReviews.map((r) => (
                <div key={r.id} style={{ borderTop: "1px solid #ccc", padding: 10 }}>
                  <strong>Оценка: {r.rating} ★</strong>
                  <p>{r.comment}</p>
                  <small>
                    {new Date(r.created_at).toLocaleString()} — пользователь {r.user_id}
                  </small>
                </div>
              ))
            )}
            {/* Форма оставить отзыв */}
            <ReviewForm productId={selectedProduct.id} onReviewAdded={loadReviews} token={token} />
          </div>
        </div>
      )}

      {/* Корзина */}
      {page === "cart" && (
        <div>
          <h2>Корзина</h2>
          {cart.length === 0 ? (
            <p>Пусто</p>
          ) : (
            <>
              {cart.map((p) => (
                <div
                  key={p.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    margin: 100,
                  }}
                >
                  <img
                    src={p.image_url}
                    alt={p.name}
                    style={{ maxWidth: 500, height: 200, marginRight: 100 }}
                  />
                  <div style={{ flex: 1 }}>
                    <b>{p.name}</b>
                    {/* Регулировка количества */}
                    <div>
                      <button onClick={() => changeQuantity(p.id, -1)}>-</button>
                      <span style={{ margin: "0 10px" }}>{p.quantity}</span>
                      <button onClick={() => changeQuantity(p.id, 1)}>+</button>
                      <button
                        onClick={() => removeFromCart(p.id)}
                        style={{ marginLeft: 10, }}
                      >
                        Удалить
                      </button>
                    </div>
                  </div>
                  <div style={{ width: 150, textAlign: "right" }}>
                    {getPriceWithDiscount(p)}
                  </div>
                </div>
              ))}
              <h3>Общая цена: {getPriceWithDiscounts(cart)}</h3>
            </>
          )}
        </div>
      )}

      {/* Оформление заказа */}
      {page === "order" && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            backgroundColor: "rgba(0,0,0,0.5)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <div
            style={{
              backgroundColor: "#fff",
              padding: 20,
              maxWidth: 600,
              width: "90%",
            }}
          >
            <h3>Оформление заказа</h3>
            {/* Имя */}
            <div style={{ marginBottom: 10 }}>
              <label>Имя: </label>
              <input
                type="text"
                value={orderData.name}
                onChange={(e) =>
                  setOrderData((prev) => ({ ...prev, name: e.target.value }))
                }
                style={{ width: "100%", padding: 8 }}
                required
              />
            </div>
            {/* Телефон */}
            <div style={{ marginBottom: 10 }}>
              <label>Телефон: </label>
              <input
                type="tel"
                value={orderData.phone}
                onChange={(e) =>
                  setOrderData((prev) => ({ ...prev, phone: e.target.value }))
                }
                style={{ width: "100%", padding: 8 }}
                required
              />
            </div>
            {/* Способ доставки */}
            <div style={{ marginBottom: 10 }}>
              <label>Способ доставки: </label>
              <select
                value={orderData.deliveryMethod}
                onChange={(e) =>
                  setOrderData((prev) => ({
                    ...prev,
                    deliveryMethod: e.target.value,
                  }))
                }
                style={{ width: "100%", padding: 8 }}
              >
                <option value="courier">Курьером</option>
                <option value="pickup">Пункт выдачи</option>
              </select>
            </div>
            {/* Адрес или пункт выдачи */}
            {orderData.deliveryMethod === "courier" && (
              <div style={{ marginBottom: 10 }}>
                <label>Адрес доставки: </label>
                <input
                  type="text"
                  value={orderData.address}
                  onChange={(e) =>
                    setOrderData((prev) => ({ ...prev, address: e.target.value }))
                  }
                  style={{ width: "100%", padding: 8 }}
                  required
                />
              </div>
            )}
            {orderData.deliveryMethod === "pickup" && (
              <div style={{ marginBottom: 10 }}>
                <label>Пункт выдачи: </label>
                <input
                  type="text"
                  placeholder="Введите адрес пункта или название"
                  value={orderData.address}
                  onChange={(e) =>
                    setOrderData((prev) => ({ ...prev, address: e.target.value }))
                  }
                  style={{ width: "100%", padding: 8 }}
                  required
                />
              </div>
            )}
            <p>Общая цена: {getPriceWithDiscounts(cart).toFixed(2)}</p>
            {/* Кнопки */}
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <button onClick={handleOrderSubmit}>Оформить заказ</button>
              <button onClick={() => setPage("cart")} style={{ marginLeft: 10 }}>Отмена</button>
            </div>
          </div>
        </div>
      )}

      {/* Сообщение подтверждения */}
      {confirmation && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            backgroundColor: "rgba(0,0,0,0.7)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            color: "white",
            fontSize: 50,
            padding: 20,
            textAlign: "center",
            zIndex: 999,
          }}
        >
          <div>
            <p>{confirmation}</p>
            <button
              onClick={() => setConfirmation(null)}
              style={{
                marginTop: 20,
                padding: "10px 20px",
                fontSize: 16,
              }}
            >
              Закрыть
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default UserProfile;
