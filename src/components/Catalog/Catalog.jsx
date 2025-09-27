import React, { useState, useEffect } from "react";

function Catalog({ token }) {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryId, setCategoryId] = useState(null);
  const [discountFilter, setDiscountFilter] = useState("all");
  const [priceSort, setPriceSort] = useState(null);
  const [fullProduct, setFullProduct] = useState(null);
  const [reviews, setReviews] = useState({}); // Отзывы по продуктам
  const [showFilters, setShowFilters] = useState(true);
  const [ratingSort, setRatingSort] = useState(null);

  // Загрузка данных и рейтингов из localStorage
  useEffect(() => {
    fetch("http://localhost:5000/api/categories")
      .then((res) => res.json())
      .then((data) => setCategories(data));
    fetch("http://localhost:5000/api/products")
      .then((res) => res.json())
      .then((data) => {
        const storedQuantities =
          JSON.parse(localStorage.getItem("productQuantities")) || {};
        const storedRatings =
          JSON.parse(localStorage.getItem("productRatings")) || {};
        const productsWithData = data.map((p) => ({
          ...p,
          quantity: storedQuantities[p.id] ?? p.quantity ?? 0,
          rating: storedRatings[p.id] ?? p.rating ?? 0,
        }));
        setProducts(productsWithData);
        setFilteredProducts(productsWithData);
      });
  }, []);

  // Фильтрация и сортировка
  useEffect(() => {
    let filtered = [...products];

    if (categoryId) {
      filtered = filtered.filter((p) => p.category_id === categoryId);
    }
    if (searchTerm) {
      filtered = filtered.filter((p) =>
        p.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    if (discountFilter === "discount") {
      filtered = filtered.filter((p) => p.discount_percentage > 0);
    } else if (discountFilter === "no_discount") {
      filtered = filtered.filter((p) => p.discount_percentage === 0);
    }
    if (priceSort) {
      filtered = [...filtered].sort((a, b) => {
        const priceA =
          a.discount_percentage > 0
            ? (a.price * (100 - a.discount_percentage)) / 100
            : a.price;
        const priceB =
          b.discount_percentage > 0
            ? (b.price * (100 - b.discount_percentage)) / 100
            : b.price;
        return priceSort === "asc" ? priceA - priceB : priceB - priceA;
      });
    }

    // Сортировка по рейтингу
    if (ratingSort === "best") {
      filtered = [...filtered].sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } else if (ratingSort === "worst") {
      filtered = [...filtered].sort((a, b) => (a.rating || 0) - (b.rating || 0));
    }

    setFilteredProducts(filtered);
  }, [categoryId, products, searchTerm, discountFilter, priceSort, ratingSort]);

  // Открытие продукта и отзывы
  const openProduct = (product) => {
    // Загружаем отзывы для продукта
    fetch(`http://localhost:5000/api/reviews/product/${product.id}`)
      .then((res) => res.json())
      .then((data) => setReviews((prev) => ({ ...prev, [product.id]: data })));
    setFullProduct(product);
  };

  const closeFullProduct = () => {
    setFullProduct(null);
  };

  // Обновление количества
  const handleQuantityChange = (productId, value) => {
    const qty = parseInt(value);
    const safeQty = isNaN(qty) ? 0 : qty;
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, quantity: safeQty } : p))
    );
    const currentQuantities =
      JSON.parse(localStorage.getItem("productQuantities")) || {};
    currentQuantities[productId] = safeQty;
    localStorage.setItem("productQuantities", JSON.stringify(currentQuantities));
    fetch(`http://localhost:5000/api/products/${productId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ quantity: safeQty }),
    });
  };

  const getQuantity = (productId) => {
    const p = products.find((p) => p.id === productId);
    return p?.quantity ?? 0;
  };

  // Обновление рейтинга
  const setRating = (productId, rating) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, rating } : p))
    );
    const storedRatings =
      JSON.parse(localStorage.getItem("productRatings")) || {};
    storedRatings[productId] = rating;
    localStorage.setItem("productRatings", JSON.stringify(storedRatings));
    fetch(`http://localhost:5000/api/products/${productId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ rating }),
    });
  };

  const stars = [1, 2, 3, 4, 5];

  const StarRating = ({ rating, onRatingChange, productId }) => {
    const handleStarClick = (star) => {
      onRatingChange(star);
      const storedRatings =
        JSON.parse(localStorage.getItem("productRatings")) || {};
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

  return (
    <div style={{ width: "100%" }}>
      {/* Информация о магазине */}
      <div
        style={{
          marginBottom: 20,
          padding: 10,
          backgroundColor: "#f5f5f5",
          borderRadius: 4,
        }}
      >
        <h2>Информация о магазине</h2>
        <p>
          Наш магазин предлагает широкий ассортимент товаров по выгодным ценам.
        </p>
        <p>Телефон для связи: +7 (123) 456-78-90</p>
      </div>
      <h1>Каталог товаров</h1>
      <button
        style={{
          marginBottom: 10,
          padding: "8px 12px",
          border: "none",
          borderRadius: "4px",
          backgroundColor: "#272929ff",
          color: "#fff",
          cursor: "pointer",
        }}
        onClick={() => setShowFilters(!showFilters)}
      >
        {showFilters ? "Скрыть фильтры" : "Показать фильтры"}
      </button>

      {showFilters && (
        <div
          style={{
            marginBottom: 15,
            border: "10px solid #ccc",
            padding: 10,
            borderRadius: 4,
          }}
        >
          {/* Категории */}
          <div style={{ marginBottom: 10 }}>
            <button
              onClick={() => setCategoryId(null)}
              style={{
                marginRight: 5,
                fontWeight: categoryId === null ? "bold" : "normal",
              }}
            >
              Все категории
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                onClick={() => setCategoryId(c.id)}
                style={{
                  marginRight: 5,
                  fontWeight: categoryId === c.id ? "bold" : "normal",
                }}
              >
                {c.name}
              </button>
            ))}
          </div>
          {/* Фильтр скидки */}
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              marginBottom: 10,
            }}
          >
            <span>Фильтр по скидке: </span>
            <button
              onClick={() => setDiscountFilter("all")}
              style={{
                marginRight: 5,
                fontWeight: discountFilter === "all" ? "bold" : "normal",
              }}
            >
              Все
            </button>
            <button
              onClick={() => setDiscountFilter("discount")}
              style={{
                marginRight: 5,
                fontWeight: discountFilter === "discount" ? "bold" : "normal",
              }}
            >
              Со скидкой
            </button>
          </div>
          {/* Сортировка по цене */}
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              marginBottom: 10,
            }}
          >
            <span>Цена: </span>
            <button
              onClick={() => setPriceSort("asc")}
              style={{
                marginRight: 5,
                fontWeight: priceSort === "asc" ? "bold" : "normal",
              }}
            >
              Дешевле
            </button>
            <button
              onClick={() => setPriceSort("desc")}
              style={{
                marginRight: 5,
                fontWeight: priceSort === "desc" ? "bold" : "normal",
              }}
            >
              Дороже
            </button>
            <button
              onClick={() => setPriceSort(null)}
              style={{
                fontWeight: !priceSort ? "bold" : "normal",
              }}
            >
              Без сортировки
            </button>
          </div>
          {/* Сортировка по рейтингу */}
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              marginBottom: 10,
            }}
          >
            <span>Сортировать по рейтингу: </span>
            <button
              onClick={() => setRatingSort("best")}
              style={{
                marginRight: 5,
                fontWeight: ratingSort === "best" ? "bold" : "normal",
              }}
            >
              Лучшие
            </button>
            <button
              onClick={() => setRatingSort("worst")}
              style={{
                marginRight: 5,
                fontWeight: ratingSort === "worst" ? "bold" : "normal",
              }}
            >
              Худшие
            </button>
            <button
              onClick={() => setRatingSort(null)}
              style={{
                fontWeight: ratingSort === null ? "bold" : "normal",
              }}
            >
              Без сортировки
            </button>
          </div>
          {/* Поиск */}
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              marginBottom: 10,
            }}
          >
            <input
              type="text"
              placeholder="Поиск..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ padding: 10, width: 500 }}
            />
          </div>
        </div>
      )}

      {/* Карточки товаров */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 10,
        }}
      >
        {filteredProducts.map((p) => {
          const discountedPrice =
            p.discount_percentage > 0
              ? (p.price * (100 - p.discount_percentage)) / 100
              : p.price;
          return (
            <div
              key={p.id}
              style={{
                display: "flex",
                flexDirection: "row",
                alignItems: "stretch",
                width: "100%",
                border: "1px solid #9e9c9cff",
                padding: 10,
                boxSizing: "border-box",
                minHeight: 200,
              }}
            >
              {/* Изображение */}
              <img
                src={p.image_url}
                alt={p.name}
                style={{
                  maxWidth: 500,
                  height: 200,
                  objectFit: "cover",
                  marginRight: 50,
                  
                }}
              />
              {/* Контент */}
              <div
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
              >
                {/* Название */}
                <h4>{p.name}</h4>
                {/* Цена и скидка */}
                {p.discount_percentage > 0 ? (
                  <div>
                    <p style={{ textDecoration: "line-through", margin: 0 }}>
                      {p.price} руб.
                    </p>
                    <p style={{ color: "red", margin: 0 }}>
                      Скидка: {p.discount_percentage}%
                    </p>
                    <p style={{ fontWeight: "bold", margin: 0 }}>
                      {discountedPrice} руб.
                    </p>
                  </div>
                ) : (
                  <p>Цена: {p.price} руб.</p>
                )}
                {/* Рейтинг звезд */}
                <div>
                  <StarRating
                    rating={p.rating}
                    onRatingChange={(star) => setRating(p.id, star)}
                    productId={p.id}
                  />
                </div>
                {/* Кнопка подробнее */}
                <button
                  onClick={() => openProduct(p)}
                  style={{
                    padding: 8,
                    backgroundColor: "#0e0e0f",
                    color: "#fff",
                    borderRadius: 40,
                    cursor: "pointer",
                    width: "10%",
                  }}
                >
                  Подробнее
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Модальное окно */}
      {fullProduct && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            backgroundColor: "rgba(63, 28, 28, 0.5)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 999,
          }}
        >
          <div
            style={{
              backgroundColor: "#fff",
              padding: 60,
              maxHeight: "90vh",
              overflowY: "auto",
              width: "80%",
              borderRadius: 8,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              position: "relative",
            }}
          >
            {/* Кнопка закрытия */}
            <button
              onClick={closeFullProduct}
              style={{
                position: "absolute",
                top: 10,
                right: 10,
                background: "transparent",
                border: "none",
                fontSize: 25,
                cursor: "pointer",
              }}
            >
              &times;
            </button>
            {/* Название и изображение */}
            <h2>{fullProduct.name}</h2>
            <img
              src={fullProduct.image_url}
              alt={fullProduct.name}
              style={{
                width: "100%",
                maxWidth: 200,
                maxHeight: 400,
                objectFit: "cover",
                margin: "20px 0",
              }}
            />
            {/* Описание и цена */}
            <p>{fullProduct.description}</p>
            <p>Цена: {fullProduct.price} руб.</p>
            {fullProduct.discount_percentage > 0 && (
              <p>Скидка: {fullProduct.discount_percentage}%</p>
            )}

            {/* Количество */}
            <div style={{ margin: "10px 0" }}>
              <strong>Количество: {getQuantity(fullProduct.id)}</strong>
            </div>

            {/* Отзывы */}
            <div style={{ width: "100%", marginTop: 20 }}>
              <h3>Отзывы</h3>
              {reviews[fullProduct.id] ? (
                reviews[fullProduct.id].length > 0 ? (
                  reviews[fullProduct.id].map((review, index) => (
                    <div
                      key={index}
                      style={{
                        border: "1px solid #ccc",
                        padding: 10,
                        marginBottom: 10,
                        borderRadius: 4,
                      }}
                    >
                      <p>
                        <strong>{review.author}</strong>:
                      </p>
                      <p>{review.comment}</p>
                      <p>Рейтинг: {review.rating} / 5</p>
                    </div>
                  ))
                ) : (
                  <p>Нет отзывов</p>
                )
              ) : (
                <p>Загрузка отзывов...</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// компонент звезд
const StarRating = ({ rating, onRatingChange, productId }) => {
  const stars = [1, 2, 3, 4, 5];

  const handleStarClick = (star) => {
    onRatingChange(star);
    const storedRatings =
      JSON.parse(localStorage.getItem("productRatings")) || {};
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

export default Catalog;