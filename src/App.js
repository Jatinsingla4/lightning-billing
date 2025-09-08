// src/App.js
import React, { useState, useEffect, useRef, useCallback } from 'react';

const App = () => {
  const [items, setItems] = useState([
    { id: Date.now(), name: '', quantity: 1, price: 0, total: 0, editingQty: false, editingPrice: false }
  ]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [billNumber, setBillNumber] = useState(1);

  const printRef = useRef();
  const customerNameRef = useRef();
  const itemRefs = useRef({});

  // Focus on customer name field on load
  useEffect(() => {
    if (customerNameRef.current) {
      customerNameRef.current.focus();
    }
  }, []);

  // Update item fields and totals
  const updateItemTotal = useCallback((id, field, value) => {
    setItems(prevItems =>
      prevItems.map(item => {
        if (item.id !== id) return item;

        const updatedItem = { ...item };

        // Allow empty string while editing so input can be cleared
        if ((field === 'quantity' || field === 'price') && value === '') {
          updatedItem[field] = '';
          // only compute total when both qty & price are numeric
          const q = Number(updatedItem.quantity);
          const p = Number(updatedItem.price);
          updatedItem.total = (!isNaN(q) && !isNaN(p)) ? q * p : 0;
          return updatedItem;
        }

        // Normal enforced update
        if (field === 'quantity') {
          const qty = Math.max(1, Number(value) || 1);
          updatedItem.quantity = qty;
        } else if (field === 'price') {
          const pr = Math.max(0, Number(value) || 0);
          updatedItem.price = pr;
        } else {
          updatedItem[field] = value;
        }

        updatedItem.total = Number(updatedItem.quantity || 0) * Number(updatedItem.price || 0);

        return updatedItem;
      })
    );
  }, []);

  // Focus/blur helpers for quantity
  const handleQtyFocus = useCallback((id) => {
    setItems(prev => prev.map(it => it.id === id ? { ...it, editingQty: true } : it));
  }, []);

  const handleQtyBlur = useCallback((id, currentValue) => {
    setItems(prev =>
      prev.map(it => {
        if (it.id !== id) return it;
        if (currentValue === '' || currentValue === undefined) {
          const qty = 1;
          return { ...it, quantity: qty, editingQty: false, total: qty * Number(it.price || 0) };
        }
        return { ...it, editingQty: false };
      })
    );
  }, []);

  // Focus/blur helpers for price
  const handlePriceFocus = useCallback((id) => {
    setItems(prev => prev.map(it => it.id === id ? { ...it, editingPrice: true } : it));
  }, []);

  const handlePriceBlur = useCallback((id, currentValue) => {
    setItems(prev =>
      prev.map(it => {
        if (it.id !== id) return it;
        if (currentValue === '' || currentValue === undefined) {
          const price = 0;
          return { ...it, price, editingPrice: false, total: Number(it.quantity || 0) * price };
        }
        return { ...it, editingPrice: false };
      })
    );
  }, []);

  // Add new item row (focus new row's Name)
  const addItem = useCallback(() => {
    const newItemId = Date.now() + Math.floor(Math.random() * 1000);
    const newItem = {
      id: newItemId,
      name: '',
      quantity: 1,
      price: 0,
      total: 0,
      editingQty: false,
      editingPrice: false
    };
    setItems(prev => [...prev, newItem]);

    // Focus new item's Name after render
    setTimeout(() => {
      if (itemRefs.current[`${newItemId}-name`]) {
        itemRefs.current[`${newItemId}-name`].focus();
      }
    }, 60);
  }, []);

  // Remove item row
  const removeItem = useCallback((id) => {
    setItems(prev => (prev.length > 1 ? prev.filter(item => item.id !== id) : prev));
  }, []);

  // Calculate grand total safely
  const grandTotal = items.reduce((sum, item) => sum + (Number(item.total) || 0), 0);

  // Auto-print functionality (unchanged behavior)
  const handleAutoPrint = useCallback(() => {
    if (grandTotal <= 0 || !customerName.trim()) return;

    const printContent = printRef.current.innerHTML;
    const printWindow = window.open('', '_blank');

    printWindow.document.write(`
      <html>
        <head>
          <title>Bill #${billNumber}</title>
          <style>
            body { font-family: Arial, sans-serif; font-size: 12px; margin: 0; padding: 0; }
            .print-container { width: 80mm; margin: 0; padding: 5px; }
            .header { text-align: center; border-bottom: 1px solid #000; padding-bottom: 5px; margin-bottom: 5px; }
            .store-name { font-size: 16px; font-weight: bold; }
            .bill-info { font-size: 10px; }
            .item-row { display: flex; justify-content: space-between; margin-bottom: 3px; font-size: 11px; }
            .item-name { width: 40%; }
            .item-qty-price { width: 35%; text-align: right; }
            .item-total { width: 25%; text-align: right; font-weight: bold; }
            .total-row { border-top: 1px solid #000; padding-top: 5px; margin-top: 5px; font-weight: bold; text-align: right; }
            .footer { text-align: center; margin-top: 10px; font-size: 9px; }
            .barcode { margin-top: 10px; text-align: center; }
          </style>
        </head>
        <body onload="window.print(); setTimeout(() => { window.close(); }, 100)">
          ${printContent}
        </body>
      </html>
    `);

    printWindow.document.close();
    printWindow.focus();
  }, [grandTotal, customerName, billNumber]);

  // Auto-print when conditions are met
  useEffect(() => {
    if (grandTotal > 0 && customerName.trim() !== '') {
      const timer = setTimeout(() => {
        handleAutoPrint();
      }, 1500);

      return () => clearTimeout(timer);
    }
  }, [grandTotal, customerName, handleAutoPrint]);

  // Generate new bill
  const generateNewBill = useCallback(() => {
    setBillNumber(prev => prev + 1);
    setCustomerName('');
    setCustomerPhone('');
    setItems([{ id: Date.now(), name: '', quantity: 1, price: 0, total: 0, editingQty: false, editingPrice: false }]);

    setTimeout(() => {
      if (customerNameRef.current) {
        customerNameRef.current.focus();
      }
    }, 100);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ctrl + Enter to add new item
      if (e.ctrlKey && e.key === 'Enter') {
        e.preventDefault();
        addItem();
      }
      // Ctrl + Shift + N for new bill
      if (e.ctrlKey && e.shiftKey && (e.key === 'N' || e.key === 'n')) {
        e.preventDefault();
        generateNewBill();
      }
      // Escape to focus on customer name
      if (e.key === 'Escape') {
        if (customerNameRef.current) {
          customerNameRef.current.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [addItem, generateNewBill]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-2">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-t-lg shadow-lg p-4 mb-4">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-3xl font-bold text-blue-600">⚡ Lightning Wholesale Billing</h1>
              <p className="text-gray-600">Speed optimized for high-volume transactions</p>
            </div>
            <div className="flex gap-2">
              <div className="bg-green-100 px-3 py-1 rounded-full">
                <span className="text-green-800 font-medium">Bill #{billNumber}</span>
              </div>
              <div className="bg-blue-100 px-3 py-1 rounded-full">
                <span className="text-blue-800 font-medium">{new Date().toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          {/* Customer Info */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-lg p-4">
              <h3 className="font-bold text-lg mb-3 text-gray-700">Customer Info</h3>
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                  <input
                    ref={customerNameRef}
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                    placeholder="Customer name"
                    autoFocus
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                    placeholder="Optional phone"
                  />
                </div>
              </div>
            </div>

            {/* Shortcuts */}
            <div className="bg-white rounded-lg shadow-lg p-4 mt-4">
              <h3 className="font-bold text-lg mb-3 text-gray-700">Keyboard Shortcuts</h3>
              <div className="text-sm space-y-1">
                <div className="flex justify-between">
                  <span>Ctrl + Enter</span>
                  <span className="text-blue-600">Add Item</span>
                </div>
                <div className="flex justify-between">
                  <span>Ctrl + Shift + N</span>
                  <span className="text-blue-600">New Bill</span>
                </div>
                <div className="flex justify-between">
                  <span>Escape</span>
                  <span className="text-blue-600">Focus Customer</span>
                </div>
              </div>
            </div>
          </div>

          {/* Billing Table */}
          <div className="lg:col-span-3">
            <div className="bg-white rounded-lg shadow-lg p-4">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-gray-700">Items</h2>
                <div className="flex gap-2">
                  <button
                    onClick={addItem}
                    className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-md transition-colors text-sm font-medium"
                  >
                    + Add Item (Ctrl+Enter)
                  </button>
                  <button
                    onClick={generateNewBill}
                    className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-md transition-colors text-sm font-medium"
                  >
                    New Bill (Ctrl+Shift+N)
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="bg-gray-50">
                      <th className="border border-gray-200 p-2 text-left">Item</th>
                      <th className="border border-gray-200 p-2 text-left">Name</th>
                      <th className="border border-gray-200 p-2 text-left">Qty</th>
                      <th className="border border-gray-200 p-2 text-left">Price</th>
                      <th className="border border-gray-200 p-2 text-left">Total</th>
                      <th className="border border-gray-200 p-2 text-left">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item, index) => (
                      <tr key={item.id} className="hover:bg-gray-50">
                        <td className="border border-gray-200 p-2 font-medium">{index + 1}</td>
                        <td className="border border-gray-200 p-2">
                          <input
                            ref={el => itemRefs.current[`${item.id}-name`] = el}
                            type="text"
                            value={item.name}
                            onChange={(e) => updateItemTotal(item.id, 'name', e.target.value)}
                            className="w-full p-1 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                            placeholder="Product name"
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                if (itemRefs.current[`${item.id}-quantity`]) {
                                  itemRefs.current[`${item.id}-quantity`].focus();
                                }
                              }
                            }}
                            onBlur={() => {
                              if (itemRefs.current[`${item.id}-quantity`]) {
                                itemRefs.current[`${item.id}-quantity`].focus();
                              }
                            }}
                          />
                        </td>
                        <td className="border border-gray-200 p-2">
                          <input
                            ref={el => itemRefs.current[`${item.id}-quantity`] = el}
                            type="number"
                            min="1"
                            value={item.editingQty ? '' : item.quantity}
                            onChange={(e) => updateItemTotal(item.id, 'quantity', e.target.value)}
                            className="w-16 p-1 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 text-right"
                            onFocus={() => handleQtyFocus(item.id)}
                            onBlur={(e) => handleQtyBlur(item.id, e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                if (itemRefs.current[`${item.id}-price`]) {
                                  itemRefs.current[`${item.id}-price`].focus();
                                }
                              }
                            }}
                          />
                        </td>
                        <td className="border border-gray-200 p-2">
                          <input
                            ref={el => itemRefs.current[`${item.id}-price`] = el}
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.editingPrice ? '' : item.price}
                            onChange={(e) => updateItemTotal(item.id, 'price', e.target.value)}
                            className="w-20 p-1 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 text-right"
                            onFocus={() => handlePriceFocus(item.id)}
                            onBlur={(e) => handlePriceBlur(item.id, e.target.value)}
                            onKeyDown={(e) => {
                              // Enter: add new item and focus its Name (addItem has its own focus)
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                addItem();
                              }

                              // Tab: move to next item's Name; if last, add new and focus its Name
                              if (e.key === 'Tab' && !e.shiftKey) {
                                const currentIndex = items.findIndex(x => x.id === item.id);
                                if (currentIndex === items.length - 1) {
                                  e.preventDefault();
                                  addItem();
                                } else {
                                  e.preventDefault();
                                  const nextItem = items[currentIndex + 1];
                                  if (nextItem && itemRefs.current[`${nextItem.id}-name`]) {
                                    itemRefs.current[`${nextItem.id}-name`].focus();
                                  }
                                }
                              }
                            }}
                          />
                        </td>
                        <td className="border border-gray-200 p-2 font-medium text-right">
                          ₹{(Number(item.total) || 0).toFixed(2)}
                        </td>
                        <td className="border border-gray-200 p-2">
                          <button
                            onClick={() => removeItem(item.id)}
                            className="bg-red-500 hover:bg-red-600 text-white px-2 py-1 rounded text-xs transition-colors"
                            disabled={items.length <= 1}
                          >
                            ✕
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Summary */}
              <div className="mt-4 bg-gray-50 p-4 rounded-lg border-t-2 border-gray-200">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div className="text-sm text-gray-600">
                    <p>Items: {items.length}</p>
                    <p>Customer: {customerName || 'Not specified'}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-green-600">₹{grandTotal.toFixed(2)}</div>
                    <div className="text-sm text-gray-500">Grand Total</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Hidden print area */}
      <div ref={printRef} className="hidden">
        <div className="print-container">
          <div className="header">
            <div className="store-name">LIGHTNING WHOLESALE</div>
            <div className="bill-info">123 Business Ave, City | Ph: 123-456-7890</div>
            <div className="bill-info">Bill #: {billNumber} | Date: {new Date().toLocaleString()}</div>
            <div className="bill-info">Customer: {customerName || 'Walk-in Customer'}</div>
            {customerPhone && <div className="bill-info">Phone: {customerPhone}</div>}
          </div>

          {items.map((item, index) => {
            const displayQty = item.quantity === '' ? 1 : item.quantity;
            const displayPrice = item.price === '' ? 0 : item.price;
            const displayTotal = Number(item.total) || (Number(displayQty) * Number(displayPrice));
            return (
              <div key={item.id} className="item-row">
                <div className="item-name">{item.name || `Item ${index + 1}`}</div>
                <div className="item-qty-price">{displayQty} × ₹{Number(displayPrice).toFixed(2)}</div>
                <div className="item-total">₹{Number(displayTotal).toFixed(2)}</div>
              </div>
            );
          })}

          <div className="total-row">
            <div>GRAND TOTAL: ₹{grandTotal.toFixed(2)}</div>
          </div>

          <div className="footer">
            <div>Thank you for your business!</div>
            <div>Visit us again</div>
            <div className="barcode">[BARCODE PLACEHOLDER]</div>
          </div>
        </div>
      </div>

      {/* Status indicator */}
      <div className="fixed bottom-4 right-4 bg-white rounded-full p-3 shadow-lg border border-gray-200">
        <div className="text-center">
          <div className="w-3 h-3 rounded-full bg-green-500 mx-auto mb-1"></div>
          <div className="text-xs text-gray-600">Auto-Print Ready</div>
        </div>
      </div>
    </div>
  );
};

export default App;
