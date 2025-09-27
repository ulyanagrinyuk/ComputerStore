import React, { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Link } from "react-router-dom";

import Register from "./components/Auth/Register";
import Login from "./components/Auth/Login";

import AdminPanel from "./components/Admin/AdminPanel";
import CategoriesManagement from "./components/Admin/CategoriesManagement";
import Products from "./components/Admin/Products";

import Catalog from "./components/Catalog/Catalog";

import UserProfile from "./components/User/UserProfile";

function App() {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem("currentUser");
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const [token, setToken] = useState(() => {
    const accessToken = localStorage.getItem("token");
    return accessToken ? accessToken : null;
  });

  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    // console.log("Регистрация выполнена");
    if (isAuthenticated === true) {
      const getUserData = async () => {
        const response = await fetch("http://localhost:5000/api/auth/me", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (response.ok) {
          const data = await response.json();
          setUser(data);
        }
      };
      getUserData();
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (user) {
      localStorage.setItem("currentUser", JSON.stringify(user));
    } else {
      localStorage.removeItem("currentUser");
    }
  }, [user]);

  useEffect(() => {
    if (token) {
      localStorage.setItem("token", token);
    } else {
      localStorage.removeItem("token");
    }
  }, [token]);

  const register = async ({ name, email, password }) => {
    const response = await fetch("http://localhost:5000/api/auth/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name, email, password }),
    });
    if (response.ok) {
      const data = await response.json();
      setToken(data.token);
      setIsAuthenticated(true);
    }
  };

  const login = async ({ name, password }) => {
    const response = await fetch("http://localhost:5000/api/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name, password }),
    });
    if (response.ok) {
      const data = await response.json();
      setToken(data.token);
      setIsAuthenticated(true);
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    setIsAuthenticated(false);
  };

  return (
    <Router>
      <div className="app"></div>
      <nav style={{ padding: "10px", background: "#eeeeeeff" }}>
        <Link
          to="/catalog"
          style={{
            marginRight: 10,
            background: "#0e00a8ff",
            color: "#eeeeeeff",
            padding: "10px",
          }}
        >
          Магазин
        </Link>
        {user ? (
          <>
            {user.role === "admin" && (
              <Link
                to="/admin"
                style={{
                  marginRight: 10,
                  background: "#ac1111ff",
                  color: "#eeeeeeff",
                  padding: "10px",
                }}
              >
                Админка
              </Link>
            )}
            <button onClick={logout}>Выйти</button>
          </>
        ) : (
          <>
            <Link
              to="/login"
              style={{
                marginRight: 10,
                background: "#206b12ff",
                color: "#eeeeeeff",
                padding: "10px",
              }}
            >
              Вход
            </Link>
            <Link
              to="/register"
              style={{
                marginRight: 10,
                background: "#921010ff",
                color: "#eeeeeeff",
                padding: "10px",
              }}
            >
              Регистрация{" "}
            </Link>
          </>
        )}
        <div className="auth-content"></div>
      </nav>

      <Routes>
        <Route path="/register" element={<Register onRegister={register} />} />
        <Route path="/login" element={<Login onLogin={login} />} />
        <Route path="/catalog" element={<Catalog user={user} />} />
        <Route
          path="/admin"
          element={user?.role === "admin" ? <AdminPanel /> : <Products />}
        />
        {/* по умолчанию перенаправление */}
        <Route path="/adminPanel" element={<AdminPanel />} />
        <Route
          path="/admin/categories"
          element={<CategoriesManagement token={token} />}
        />
        <Route path="/admin/products" element={<Products token={token} />} />
        <Route path="/catalog" element={<Catalog token={token} />} />
        <Route path="/userProfile" element={<UserProfile token={token} />} />
      </Routes>
    </Router>
  );
}

export default App;
