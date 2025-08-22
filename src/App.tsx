import { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css'; // Yeh line zaroori hai
import type { Product, OrderItem } from './types';

// Naye types define karen
type Order = {
  id: number;
  total_amount: string;
  discount: string;
  created_at: string;
};

type FullOrderDetails = Order & {
    items: OrderItem[];
};

function App() {
  const [isOrderPanelOpen, setIsOrderPanelOpen] = useState(true);
  const [order, setOrder] = useState<OrderItem[]>([]);
  const [cashReceived, setCashReceived] = useState(0);
  const [discount, setDiscount] = useState(0);
  const [discountPercentage, setDiscountPercentage] = useState(0);
  
  const [products, setProducts] = useState<Product[]>([]);
  const [newProductName, setNewProductName] = useState('');
  const [newProductPrice, setNewProductPrice] = useState('');
  const [newProductStock, setNewProductStock] = useState('');
  const [paymentMessage, setPaymentMessage] = useState('');

  const [activeView, setActiveView] = useState('sales');
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<FullOrderDetails | null>(null);

  const [searchTerm, setSearchTerm] = useState('');

  const fetchProducts = async () => {
    try {
      // Ab sirf relative path hai
      const response = await axios.get('/api/products'); 
      setProducts(response.data);
    } catch (error) {
      console.error("Error fetching products:", error);
    }
  };

  const fetchOrders = async () => {
    try {
      // Ab sirf relative path hai
      const response = await axios.get('/api/orders');
      setOrders(response.data);
    } catch (error) {
      console.error("Error fetching orders:", error);
    }
  };

  const fetchOrderDetails = async (orderId: number) => {
    try {
      // Ab sirf relative path hai
      const response = await axios.get(`/api/orders/${orderId}`);
      setSelectedOrder(response.data);
    } catch (error) {
      console.error("Error fetching order details:", error);
    }
  };

  const handleResetStock = async () => {
    try {
      // Ab sirf relative path hai
      await axios.put('/api/products/reset-stock');
      fetchProducts();
    } catch (error) {
      console.error("Error resetting stock:", error);
    }
  };

  const handleUpdateStock = async (id: number, stock: number) => {
    try {
      // Ab sirf relative path hai
      await axios.put(`/api/products/${id}`, { stock });
      fetchProducts();
    } catch (error) {
      console.error("Error updating stock:", error);
    }
  };

  const handleAddProduct = async () => {
    if (!newProductName || !newProductPrice || !newProductStock) {
      alert('Sab fields fill karna zaroori hai.');
      return;
    }
    const product = {
      name: newProductName,
      price: parseFloat(newProductPrice),
      stock: parseInt(newProductStock)
    };
    try {
      // Ab sirf relative path hai
      await axios.post('/api/products', product);
      fetchProducts();
      setNewProductName('');
      setNewProductPrice('');
      setNewProductStock('');
    } catch (error) {
      console.error("Error adding product:", error);
    }
  };

  const handleProcessPayment = async () => {
    if (order.length === 0) {
      setPaymentMessage('Order empty hai. Pehle kuch products add karen.');
      return;
    }
    if (cashReceived < totalAmount) {
      setPaymentMessage('Cash received total amount se kam hai.');
      return;
    }
    try {
      // Ab sirf relative path hai
      const response = await axios.post('/api/orders', {
        orderItems: order,
        totalAmount: totalAmount,
        discount: discount,
      });
      setPaymentMessage(response.data);
      setOrder([]);
      setCashReceived(0);
      setDiscount(0);
      setDiscountPercentage(0);
    } catch (error) {
      console.error("Error processing payment:", error);
      setPaymentMessage('Payment process karne mein masla hua.');
    }
  };

  useEffect(() => {
    if (activeView === 'sales') {
        fetchProducts();
    } else if (activeView === 'orders') {
        fetchOrders();
    }
  }, [activeView]);

  const handleAddOrderItem = (product: Product) => {
    const existingItem = order.find(item => item.id === product.id);
    if (existingItem) {
      setOrder(order.map(item =>
        item.id === product.id
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ));
    } else {
      setOrder([...order, {
        id: product.id,
        name: product.name,
        price: parseFloat(product.price),
        quantity: 1
      }]);
    }
    // Update stock in the database
    const newStock = product.stock - 1;
    handleUpdateStock(product.id, newStock);
  };

  const handleRemoveOrderItem = (id: number) => {
    setOrder(order.filter(item => item.id !== id));
    // Optionally update stock in the database
  };

  const handleApplyDiscount = () => {
    const calculatedDiscount = totalAmount * (discountPercentage / 100);
    setDiscount(calculatedDiscount);
  };

  const subtotal = order.reduce((acc, item) => acc + (item.price * item.quantity), 0);
  const totalAmount = subtotal - discount;
  const changeDue = cashReceived > totalAmount ? cashReceived - totalAmount : 0;

  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="pos-layout">
      <aside className="sidebar">
        <div className="logo">POS App</div>
        <nav>
          <ul>
            <li onClick={() => setActiveView('sales')}>Sales</li>
            <li onClick={() => setActiveView('orders')}>Orders</li>
            <li onClick={() => setActiveView('manage-products')}>Manage Products</li>
          </ul>
        </nav>
      </aside>

      <main className="main-content">
        {activeView === 'sales' && (
          <section className="sales-view">
            <header className="main-header">
              <h1>Sales</h1>
              <div className="search-bar-container">
                  <input 
                      type="text" 
                      placeholder="Search products..." 
                      className="search-input"
                      value={searchTerm}
                      onChange={e => setSearchTerm(e.target.value)}
                  />
              </div>
            </header>
            <div className="product-list">
              {filteredProducts.map(product => (
                <div key={product.id} className="product-card" onClick={() => handleAddOrderItem(product)}>
                  <div className="product-info">
                    <h3>{product.name}</h3>
                    <p>Price: {product.price}</p>
                    <p>Stock: {product.stock}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {activeView === 'orders' && (
          <section className="orders-view">
            <h1>Orders History</h1>
            {selectedOrder ? (
              <div className="order-details-view">
                <button onClick={() => setSelectedOrder(null)} className="back-btn">Back to Orders</button>
                <h2>Order #{selectedOrder.id}</h2>
                <p>Date: {new Date(selectedOrder.created_at).toLocaleString()}</p>
                <p>Discount: {parseFloat(selectedOrder.discount).toFixed(2)} SAR</p>
                <p>Total Amount: {parseFloat(selectedOrder.total_amount).toFixed(2)} SAR</p>
                <h3>Items:</h3>
                <ul>
                  {selectedOrder.items.map((item, index) => (
                    <li key={index}>
                      {item.name} - Quantity: {item.quantity} - Price: {item.price}
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <table className="orders-list">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Date</th>
                    <th>Total Amount</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map(order => (
                    <tr key={order.id}>
                      <td>{order.id}</td>
                      <td>{new Date(order.created_at).toLocaleString()}</td>
                      <td>{parseFloat(order.total_amount).toFixed(2)} SAR</td>
                      <td><button onClick={() => fetchOrderDetails(order.id)}>View Details</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        )}
        
        {activeView === 'manage-products' && (
          <section className="manage-products-view">
            <h1>Manage Products</h1>
            <div className="add-product-form">
              <h2>Add New Product</h2>
              <input type="text" placeholder="Product Name" value={newProductName} onChange={e => setNewProductName(e.target.value)} />
              <input type="text" placeholder="Price" value={newProductPrice} onChange={e => setNewProductPrice(e.target.value)} />
              <input type="text" placeholder="Stock" value={newProductStock} onChange={e => setNewProductStock(e.target.value)} />
              <button onClick={handleAddProduct}>Add Product</button>
            </div>

            <div className="product-list-manager">
              <h2>Current Products</h2>
              <button className="reset-stock-btn" onClick={handleResetStock}>Reset Stock (Set to 10)</button>
              <ul>
                {products.map(product => (
                  <li key={product.id} className="product-item">
                    {product.name} - Price: {product.price} - Stock: {product.stock}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

      </main>

      {isOrderPanelOpen && (
        <aside className="order-panel">
          <h2>Order</h2>
          <div className="order-list">
            {order.length === 0 ? (
              <p>Order khali hai.</p>
            ) : (
              <ul>
                {order.map(item => (
                  <li key={item.id}>
                    {item.name} x {item.quantity} - {(item.price * item.quantity).toFixed(2)} SAR
                    <button onClick={() => handleRemoveOrderItem(item.id)}>Remove</button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          
          <div className="summary-section">
            <div className="amounts">
              <div className="subtotal">Subtotal: {subtotal.toFixed(2)} SAR</div>
              <div className="discount-input">
                  <input
                      type="text"
                      placeholder="Discount %"
                      value={discountPercentage}
                      onChange={e => setDiscountPercentage(parseFloat(e.target.value) || 0)}
                  />
                  <button 
                      onClick={handleApplyDiscount} 
                      className="apply-discount-btn"
                  >
                      Apply Discount
                  </button>
              </div>

              <div className="total-amount">Total: {totalAmount.toFixed(2)} SAR</div>
            </div>
            
            <div className="payment-section">
              <label htmlFor="cashReceived">Cash Received:</label>
              <input 
                type="text"
                id="cashReceived"
                value={cashReceived}
                onChange={e => setCashReceived(parseFloat(e.target.value) || 0)}
              />
              <div className="change-due">Change: {changeDue.toFixed(2)} SAR</div>
            </div>
            <button 
              className="checkout-btn"
              onClick={handleProcessPayment}
            >
              Process Payment
            </button>
            {paymentMessage && (
              <div className="payment-message">
                {paymentMessage.split('\n').map((line, index) => (
                  <p key={index}>{line}</p>
                ))}
              </div>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}

export default App;