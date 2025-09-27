import React from "react";
import { Link, Routes, Route } from "react-router-dom";

const Admin = () => {
  return (
    <div className="admin-container">
      <h1>Панель управления</h1>
      <nav className="admin-nav">
        <Link to="/admin/categories" className="nav-link">
          Категории
        </Link>
        <Link to="/admin/products" className="nav-link">
          Товары
        </Link>
      </nav>
      <div className="admin-content"></div>
    </div>
  );
};

export default Admin;
