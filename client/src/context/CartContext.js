import React, { createContext, useState, useContext, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { useAuth } from './AuthContext';

const CartContext = createContext();

export const useCart = () => useContext(CartContext);

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const { user, isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated) {
      fetchCart();
    } else {
      loadLocalCart();
    }
  }, [isAuthenticated]);

  const fetchCart = async () => {
    try {
      const { data } = await axios.get('/api/users/cart');
      setCartItems(data.cart || []);
    } catch (error) {
      console.error('Failed to fetch cart:', error);
    }
  };

  const loadLocalCart = () => {
    const localCart = localStorage.getItem('cart');
    if (localCart) {
      setCartItems(JSON.parse(localCart));
    }
  };

  const saveLocalCart = (items) => {
    localStorage.setItem('cart', JSON.stringify(items));
  };

  const addToCart = async (product, quantity = 1) => {
    try {
      if (isAuthenticated) {
        const { data } = await axios.post('/api/users/cart', {
          productId: product._id,
          quantity
        });
        setCartItems(data.cart);
        toast.success('Added to cart!');
      } else {
        setCartItems(prevItems => {
          const existingItem = prevItems.find(item => item.product._id === product._id);
          let newItems;
          
          if (existingItem) {
            newItems = prevItems.map(item =>
              item.product._id === product._id
                ? { ...item, quantity: item.quantity + quantity }
                : item
            );
          } else {
            newItems = [...prevItems, { product, quantity }];
          }
          
          saveLocalCart(newItems);
          toast.success('Added to cart!');
          return newItems;
        });
      }
    } catch (error) {
      toast.error('Failed to add to cart');
    }
  };

  const removeFromCart = async (productId) => {
    try {
      if (isAuthenticated) {
        const { data } = await axios.delete(`/api/users/cart/${productId}`);
        setCartItems(data.cart);
      } else {
        setCartItems(prevItems => {
          const newItems = prevItems.filter(item => item.product._id !== productId);
          saveLocalCart(newItems);
          return newItems;
        });
      }
      toast.success('Removed from cart');
    } catch (error) {
      toast.error('Failed to remove from cart');
    }
  };

  const updateQuantity = async (productId, quantity) => {
    if (quantity < 1) return;

    try {
      if (isAuthenticated) {
        const { data } = await axios.put(`/api/users/cart/${productId}`, { quantity });
        setCartItems(data.cart);
      } else {
        setCartItems(prevItems => {
          const newItems = prevItems.map(item =>
            item.product._id === productId
              ? { ...item, quantity }
              : item
          );
          saveLocalCart(newItems);
          return newItems;
        });
      }
    } catch (error) {
      toast.error('Failed to update quantity');
    }
  };

  const clearCart = () => {
    setCartItems([]);
    localStorage.removeItem('cart');
  };

  const getCartTotal = () => {
    return cartItems.reduce((total, item) => {
      const price = item.product.discountedPrice || item.product.price;
      return total + price * item.quantity;
    }, 0);
  };

  const getCartCount = () => {
    return cartItems.reduce((count, item) => count + item.quantity, 0);
  };

  const value = {
    cartItems,
    loading,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    getCartTotal,
    getCartCount
  };

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
};