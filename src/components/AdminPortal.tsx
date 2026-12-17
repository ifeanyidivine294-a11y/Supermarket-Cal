import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { Product } from '../types';
import { formatNaira } from '../utils/format';
import {
  ShieldCheck,
  Search,
  Plus,
  Edit2,
  Trash2,
  RefreshCw,
  Download,
  AlertCircle,
  TrendingUp,
  FileSpreadsheet,
  CheckCircle,
  UserCheck,
  UserX,
  History,
  Sliders,
} from 'lucide-react';
import { AddProductModal } from './AddProductModal';

interface AdminPortalProps {
  onOpenSettings: () => void;
}

export const AdminPortal: React.FC<AdminPortalProps> = () => {
  const {
    products,
    sales,
    staffUsers,
    inventoryMovements,
    toggleStaffActiveStatus,
    updateProduct,
    deleteProduct,
    resetToSampleInventory,
    storeSettings,
    updateStoreSettings,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'overview' | 'products' | 'monitoring' | 'staff' | 'reports'>('overview');
  const [productSearch, setProductSearch] = useState('');
  const [staffSearch, setStaffSearch] = useState('');
  const [selectedStaffUidFilter, setSelectedStaffUidFilter] = useState<string>('All');
  const [monitoringProductFilter, setMonitoringProductFilter] = useState<string>('All');
  const [monitoringDateFilter, setMonitoringDateFilter] = useState<string>('');
  const [selectedProductToEdit, setSelectedProductToEdit] = useState<Product | null>(null);
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);

  // Store & discount config state
  const [thresholdInput, setThresholdInput] = useState<number>(storeSettings.lowStockThreshold || 10);
  const [allowDiscounts, setAllowDiscounts] = useState<boolean>(
    storeSettings.discountPermissions?.allowSalespersonDiscounts ?? true
  );
  const [maxPctDiscount, setMaxPctDiscount] = useState<number>(
    storeSettings.discountPermissions?.maxDiscountPercentage ?? 25
  );
  const [maxFixedDiscount, setMaxFixedDiscount] = useState<number>(
    storeSettings.discountPermissions?.maxFixedDiscount ?? 10000
  );
  const [settingsSavedMsg, setSettingsSavedMsg] = useState<string | null>(null);

  // Sales time filters
  const [timeFilter, setTimeFilter] = useState<'today' | 'week' | 'month' | 'all'>('all');

  // Filter sales based on time range
  const filteredSales = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);

    const weekAgo = new Date();
    weekAgo.setDate(now.getDate() - 7);

    const monthAgo = new Date();
    monthAgo.setDate(now.getDate() - 30);

    return sales.filter((s) => {
      const saleDate = new Date(s.createdAt);

      if (timeFilter === 'today') {
        return s.createdAt.slice(0, 10) === todayStr;
      }
      if (timeFilter === 'week') {
        return saleDate >= weekAgo;
      }
      if (timeFilter === 'month') {
        return saleDate >= monthAgo;
      }
      return true;
    });
  }, [sales, timeFilter]);

  // Monitoring table filters
  const monitoringFilteredSales = useMemo(() => {
    return filteredSales.filter((s) => {
      if (selectedStaffUidFilter !== 'All' && s.salespersonUid !== selectedStaffUidFilter) {
        return false;
      }
      if (monitoringDateFilter && s.createdAt.slice(0, 10) !== monitoringDateFilter) {
        return false;
      }
      if (
        monitoringProductFilter !== 'All' &&
        !s.items.some((i) => i.productId === monitoringProductFilter)
      ) {
        return false;
      }
      return true;
    });
  }, [filteredSales, selectedStaffUidFilter, monitoringDateFilter, monitoringProductFilter]);

  // Overall calculations
  const totalRevenue = useMemo(() => {
    return filteredSales.reduce((acc, s) => acc + s.grandTotal, 0);
  }, [filteredSales]);

  const totalTransactions = filteredSales.length;

  const totalQuantitySold = useMemo(() => {
    return filteredSales.reduce(
      (acc, s) => acc + s.items.reduce((sum, item) => sum + item.quantity, 0),
      0
    );
  }, [filteredSales]);

  const totalDiscountsGiven = useMemo(() => {
    return filteredSales.reduce((acc, s) => acc + (s.discountAmount || 0), 0);
  }, [filteredSales]);

  // Low stock products
  const lowStockProducts = useMemo(() => {
    return products.filter((p) => p.stockQuantity <= (storeSettings.lowStockThreshold || 10));
  }, [products, storeSettings.lowStockThreshold]);

  // Staff Performance aggregations
  const staffPerformance = useMemo(() => {
    const map: Record<
      string,
      {
        uid: string;
        name: string;
        role: string;
        transactions: number;
        totalSales: number;
        totalQty: number;
      }
    > = {};

    filteredSales.forEach((s) => {
      const key = s.salespersonUid || s.salespersonName || 'Unassigned Staff';
      if (!map[key]) {
        map[key] = {
          uid: s.salespersonUid,
          name: s.salespersonName || 'Staff',
          role: s.salespersonRole || 'Cashier',
          transactions: 0,
          totalSales: 0,
          totalQty: 0,
        };
      }
      map[key].transactions += 1;
      map[key].totalSales += s.grandTotal;
      map[key].totalQty += s.items.reduce((sum, item) => sum + item.quantity, 0);
    });

    return Object.values(map);
  }, [filteredSales]);

  // Best selling products
  const bestSellers = useMemo(() => {
    const map: Record<string, { name: string; qty: number; revenue: number }> = {};
    filteredSales.forEach((s) => {
      s.items.forEach((item) => {
        if (!map[item.name]) {
          map[item.name] = { name: item.name, qty: 0, revenue: 0 };
        }
        map[item.name].qty += item.quantity;
        map[item.name].revenue += item.lineTotal;
      });
    });
    return Object.values(map).sort((a, b) => b.qty - a.qty).slice(0, 5);
  }, [filteredSales]);

  // Export Sales to CSV
  const handleExportCSV = () => {
    const source = activeTab === 'monitoring' ? monitoringFilteredSales : sales;
    if (source.length === 0) return;

    const headers = [
      'Receipt Number',
      'Date & Time',
      'Salesperson Name',
      'Office Role',
      'Pricing Mode',
      'Items Summary',
      'Subtotal (NGN)',
      'Discount (NGN)',
      'Grand Total (NGN)',
      'Amount Paid (NGN)',
      'Change (NGN)',
    ];

    const rows = source.map((s) => {
      const itemsSummary = s.items
        .map((i) => `${i.name} (${i.quantity}x @ NGN ${i.unitPrice})`)
        .join('; ');
      return [
        s.receiptNumber,
        new Date(s.createdAt).toLocaleString('en-NG'),
        `"${s.salespersonName}"`,
        `"${s.salespersonRole}"`,
        s.pricingMode,
        `"${itemsSummary}"`,
        s.subtotal,
        s.discountAmount,
        s.grandTotal,
        s.amountPaid,
        s.change,
      ].join(',');
    });

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `TrustedSupermarketCal_Sales_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSaveStoreSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateStoreSettings({
      lowStockThreshold: Number(thresholdInput) || 10,
      discountPermissions: {
        allowSalespersonDiscounts: allowDiscounts,
        maxDiscountPercentage: Math.min(100, Math.max(0, Number(maxPctDiscount) || 0)),
        maxFixedDiscount: Math.max(0, Number(maxFixedDiscount) || 0),
      },
    });
    setSettingsSavedMsg('Business rules & discount limits saved to Firestore.');
    setTimeout(() => setSettingsSavedMsg(null), 3500);
  };

  // Filtered products list
  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
      p.category.toLowerCase().includes(productSearch.toLowerCase())
  );

  // Filtered registered staff list
  const filteredStaffUsers = staffUsers.filter(
    (u) =>
      u.fullName.toLowerCase().includes(staffSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(staffSearch.toLowerCase()) ||
      (u.officeRole || '').toLowerCase().includes(staffSearch.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Admin Sub-Nav Header */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/90 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-[#12A84A] flex items-center justify-center font-bold shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold text-[#071B3A]">
              Administrator Command Portal
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              Private Executive Management · Real-Time Firestore Monitoring
            </p>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-2xl overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
              activeTab === 'overview'
                ? 'bg-white text-[#071B3A] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Dashboard
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('products')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
              activeTab === 'products'
                ? 'bg-white text-[#071B3A] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Products ({products.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('monitoring')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
              activeTab === 'monitoring'
                ? 'bg-white text-[#071B3A] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Sales Monitoring
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('staff')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
              activeTab === 'staff'
                ? 'bg-white text-[#071B3A] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Salespeople ({staffUsers.filter((u) => u.accountType !== 'admin').length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('reports')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
              activeTab === 'reports'
                ? 'bg-white text-[#071B3A] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Reports & Rules
          </button>
        </div>
      </div>

      {/* 1. OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-slate-800">Performance Metrics</h2>
            <div className="inline-flex rounded-xl bg-slate-200/70 p-1 text-xs font-bold">
              {(['today', 'week', 'month', 'all'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTimeFilter(t)}
                  className={`px-3 py-1 rounded-lg capitalize transition-colors ${
                    timeFilter === t ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {t === 'today' ? 'Today' : t === 'week' ? 'This Week' : t === 'month' ? 'This Month' : 'All Time'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-sm">
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                Total Revenue
              </div>
              <div className="text-2xl font-black text-[#12A84A] font-mono leading-tight">
                {formatNaira(totalRevenue)}
              </div>
              <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
                <span>Verified Firestore sales</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-sm">
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                Completed Transactions
              </div>
              <div className="text-2xl font-black text-[#071B3A] font-mono leading-tight">
                {totalTransactions.toLocaleString()}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                Average ticket: {formatNaira(totalTransactions ? Math.round(totalRevenue / totalTransactions) : 0)}
              </div>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-sm">
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                Quantity of Goods Sold
              </div>
              <div className="text-2xl font-black text-amber-600 font-mono leading-tight">
                {totalQuantitySold.toLocaleString()}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">Units deducted atomically</div>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-sm">
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                Registered Staff
              </div>
              <div className="text-2xl font-black text-purple-600 font-mono leading-tight">
                {staffUsers.filter((u) => u.active).length || staffPerformance.length}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">Active personnel accounts</div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                    <AlertCircle className="w-4 h-4" />
                  </div>
                  <h3 className="font-extrabold text-sm text-slate-900">
                    Products Running Low on Stock ({lowStockProducts.length})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('products')}
                  className="text-xs font-bold text-[#12A84A] hover:underline"
                >
                  Manage Stock
                </button>
              </div>

              {lowStockProducts.length === 0 ? (
                <div className="p-4 rounded-2xl bg-emerald-50 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                  All supermarket products are currently above the safety threshold.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto">
                  {lowStockProducts.map((p) => (
                    <div key={p.productId} className="py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-bold text-slate-800">{p.name}</div>
                        <div className="text-[10px] text-slate-400">{p.category}</div>
                      </div>
                      <div className="text-right">
                        <span className="px-2 py-0.5 rounded-full font-bold text-[10px] bg-red-100 text-red-700">
                          {p.stockQuantity} remaining
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-emerald-50 text-[#12A84A] flex items-center justify-center">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                  <h3 className="font-extrabold text-sm text-slate-900">Top Selling Products</h3>
                </div>
              </div>

              {bestSellers.length === 0 ? (
                <div className="p-4 rounded-2xl bg-slate-50 text-slate-500 text-xs">
                  No sales recorded in selected period.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {bestSellers.map((item, idx) => (
                    <div key={item.name} className="py-2.5 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2.5">
                        <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-600 font-extrabold flex items-center justify-center text-[10px]">
                          {idx + 1}
                        </span>
                        <span className="font-bold text-slate-800">{item.name}</span>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-[#12A84A] font-mono">{formatNaira(item.revenue)}</div>
                        <div className="text-[10px] text-slate-400">{item.qty} units sold</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. PRODUCTS TAB */}
      {activeTab === 'products' && (
        <div className="space-y-4">
          <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/90 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Search products by title or category..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-[#12A84A] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (confirm('Reset catalogue to the 40 preloaded sample Nigerian supermarket products?')) {
                    resetToSampleInventory();
                  }
                }}
                className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-1.5 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reset to Sample Inventory</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedProductToEdit(null);
                  setIsAddProductOpen(true);
                }}
                className="px-4 py-2 rounded-xl bg-[#12A84A] hover:bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Add Product</span>
              </button>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-4">Product</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Retail Price</th>
                    <th className="py-3 px-4 text-right">Small Biz Price</th>
                    <th className="py-3 px-4 text-center">Stock</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredProducts.map((p) => {
                    const hasSizes = p.pricingType === 'sizes' && p.sizes.length > 0;
                    const retailDisplay = hasSizes
                      ? `from ${formatNaira(p.sizes[0].retailPrice)}`
                      : formatNaira(p.retailPrice);
                    const smallBizDisplay = hasSizes
                      ? `from ${formatNaira(p.sizes[0].smallBusinessPrice)}`
                      : formatNaira(p.smallBusinessPrice);

                    return (
                      <tr key={p.productId} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4 flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center p-0.5">
                            <img
                              src={p.imageURL}
                              alt={p.name}
                              className="w-full h-full object-contain"
                              onError={(e) => {
                                (e.currentTarget as HTMLImageElement).src =
                                  'https://images.unsplash.com/photo-1542838132-92c53300491e?w=400&auto=format&fit=crop&q=80';
                              }}
                            />
                          </div>
                          <div>
                            <div className="font-bold text-slate-900">{p.name}</div>
                            {hasSizes && (
                              <div className="text-[10px] text-slate-400">
                                {p.sizes.map((s) => s.label).join(', ')}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-600">{p.category}</td>
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => updateProduct(p.productId, { active: !p.active })}
                            className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase transition-colors ${
                              p.active !== false
                                ? 'bg-emerald-50 text-[#12A84A] hover:bg-emerald-100'
                                : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                            }`}
                          >
                            {p.active !== false ? 'Active' : 'Unavailable'}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-[#12A84A] font-mono">
                          {retailDisplay}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-blue-600 font-mono">
                          {smallBizDisplay}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                              p.stockQuantity <= (storeSettings.lowStockThreshold || 10)
                                ? 'bg-red-100 text-red-700'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {p.stockQuantity}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedProductToEdit(p);
                                setIsAddProductOpen(true);
                              }}
                              className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                              title="Edit product"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (confirm(`Are you sure you want to delete "${p.name}"? Historical sales records will remain intact.`)) {
                                  deleteProduct(p.productId);
                                }
                              }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                              title="Delete product"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 3. SALES MONITORING TAB (ADMIN ONLY) */}
      {activeTab === 'monitoring' && (
        <div className="space-y-5">
          <div className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-extrabold text-[#071B3A]">
                Salesperson Performance & Registers
              </h2>
              <p className="text-xs text-slate-500">
                Click any salesperson row to inspect their individual sales history, or filter by employee, date, or product.
              </p>
            </div>

            <button
              type="button"
              onClick={handleExportCSV}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-sm shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV Report</span>
            </button>
          </div>

          {/* Searchable Salesperson Aggregation Table */}
          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Salesperson Registry Breakdown
              </h3>
              {selectedStaffUidFilter !== 'All' && (
                <button
                  type="button"
                  onClick={() => setSelectedStaffUidFilter('All')}
                  className="text-xs font-bold text-[#1769E0] hover:underline"
                >
                  Show All Employees
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-5">Salesperson</th>
                    <th className="py-3 px-5">Office Role</th>
                    <th className="py-3 px-5 text-center">Transactions</th>
                    <th className="py-3 px-5 text-center">Units Sold</th>
                    <th className="py-3 px-5 text-right">Total Generated (₦)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {staffPerformance.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400">
                        No sales transactions recorded yet.
                      </td>
                    </tr>
                  ) : (
                    staffPerformance.map((st) => (
                      <tr
                        key={st.uid}
                        onClick={() =>
                          setSelectedStaffUidFilter(
                            selectedStaffUidFilter === st.uid ? 'All' : st.uid
                          )
                        }
                        className={`cursor-pointer transition-colors ${
                          selectedStaffUidFilter === st.uid
                            ? 'bg-emerald-50/70'
                            : 'hover:bg-slate-50/70'
                        }`}
                      >
                        <td className="py-3.5 px-5 font-bold text-slate-900">{st.name}</td>
                        <td className="py-3.5 px-5 text-slate-600">{st.role}</td>
                        <td className="py-3.5 px-5 text-center font-bold text-slate-800 font-mono">
                          {st.transactions}
                        </td>
                        <td className="py-3.5 px-5 text-center font-bold text-slate-800 font-mono">
                          {st.totalQty}
                        </td>
                        <td className="py-3.5 px-5 text-right font-extrabold text-[#12A84A] font-mono text-sm">
                          {formatNaira(st.totalSales)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Filter Controls for Transaction Log */}
          <div className="bg-white rounded-3xl p-4 border border-slate-200/90 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                Filter by Employee
              </label>
              <select
                value={selectedStaffUidFilter}
                onChange={(e) => setSelectedStaffUidFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
              >
                <option value="All">All Employees</option>
                {staffPerformance.map((st) => (
                  <option key={st.uid} value={st.uid}>
                    {st.name} ({st.role})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                Filter by Product
              </label>
              <select
                value={monitoringProductFilter}
                onChange={(e) => setMonitoringProductFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
              >
                <option value="All">All Products</option>
                {products.map((p) => (
                  <option key={p.productId} value={p.productId}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                Filter by Date
              </label>
              <input
                type="date"
                value={monitoringDateFilter}
                onChange={(e) => setMonitoringDateFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
              />
            </div>
          </div>

          {/* Individual Sales Transactions Audit Log */}
          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Full Financial Transaction Log ({monitoringFilteredSales.length})
              </h3>
            </div>

            <div className="overflow-x-auto max-h-96">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px] sticky top-0 z-10">
                    <th className="py-3 px-4">Receipt #</th>
                    <th className="py-3 px-4">Date & Time</th>
                    <th className="py-3 px-4">Cashier / Staff</th>
                    <th className="py-3 px-4">Mode</th>
                    <th className="py-3 px-4">Items Count</th>
                    <th className="py-3 px-4 text-right">Subtotal</th>
                    <th className="py-3 px-4 text-right">Discount</th>
                    <th className="py-3 px-4 text-right">Grand Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {monitoringFilteredSales.map((s) => (
                    <tr key={s.saleId} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-900 font-mono">
                        {s.receiptNumber}
                      </td>
                      <td className="py-3 px-4 text-slate-500">
                        {new Date(s.createdAt).toLocaleString('en-NG', {
                          dateStyle: 'short',
                          timeStyle: 'short',
                        })}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-800">
                        {s.salespersonName}
                        <span className="text-[10px] text-slate-400 block">{s.salespersonRole}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="capitalize text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                          {s.pricingMode.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {s.items.reduce((sum, i) => sum + i.quantity, 0)} items ({s.items.length} lines)
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-slate-600">
                        {formatNaira(s.subtotal)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-amber-600">
                        {s.discountAmount > 0 ? `-${formatNaira(s.discountAmount)}` : '₦0'}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-[#12A84A] font-mono text-sm">
                        {formatNaira(s.grandTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 4. SALESPERSON MANAGEMENT TAB */}
      {activeTab === 'staff' && (
        <div className="space-y-4">
          <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/90 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-[#071B3A]">
                Registered Salespeople & Access Control
              </h2>
              <p className="text-xs text-slate-500">
                Activate or deactivate employee accounts in real time. Deactivated staff cannot complete POS checkouts.
              </p>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={staffSearch}
                onChange={(e) => setStaffSearch(e.target.value)}
                placeholder="Search staff by name, email, role..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-[#12A84A] focus:outline-none"
              />
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-4">Staff Member</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Office Role</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStaffUsers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400">
                        No registered staff accounts found in Firestore yet.
                      </td>
                    </tr>
                  ) : (
                    filteredStaffUsers.map((staff) => (
                      <tr key={staff.uid} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center font-bold text-slate-600 shrink-0">
                              {staff.photoURL ? (
                                <img src={staff.photoURL} alt={staff.fullName} className="w-full h-full object-cover" />
                              ) : (
                                staff.fullName.charAt(0).toUpperCase()
                              )}
                            </div>
                            <div>
                              <div className="font-bold text-slate-900">{staff.fullName}</div>
                              {staff.phone && <div className="text-[10px] text-slate-400">{staff.phone}</div>}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-600 font-mono text-[11px]">{staff.email}</td>
                        <td className="py-3 px-4 font-semibold text-slate-700">
                          {staff.accountType === 'admin' ? 'Owner / Administrator' : staff.officeRole || 'Pending Profile'}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              staff.active
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-red-100 text-red-700'
                            }`}
                          >
                            {staff.active ? 'Active' : 'Deactivated'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          {staff.accountType === 'admin' ? (
                            <span className="text-[11px] font-bold text-slate-400">Protected Owner</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => toggleStaffActiveStatus(staff.uid, staff.active)}
                              className={`px-3 py-1.5 rounded-xl font-bold text-[11px] inline-flex items-center gap-1 transition-colors ${
                                staff.active
                                  ? 'bg-red-50 hover:bg-red-100 text-red-700'
                                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                              }`}
                            >
                              {staff.active ? (
                                <>
                                  <UserX className="w-3.5 h-3.5" />
                                  <span>Deactivate</span>
                                </>
                              ) : (
                                <>
                                  <UserCheck className="w-3.5 h-3.5" />
                                  <span>Activate</span>
                                </>
                              )}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 5. REPORTS & STORE SETTINGS TAB */}
      {activeTab === 'reports' && (
        <div className="space-y-5">
          <div className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-sm flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-[#071B3A]">
                Business Financial Reports & Store Controls
              </h2>
              <p className="text-xs text-slate-500">
                Revenue streams, inventory movement history, and salesperson discount permissions.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportCSV}
              className="px-4 py-2.5 rounded-xl bg-[#12A84A] hover:bg-emerald-600 text-white text-xs font-bold flex items-center gap-2 shadow-sm transition-all"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Download Full CSV</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-sm">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
                Pricing Mode Volume
              </h3>
              {(() => {
                const retailSales = sales.filter((s) => s.pricingMode === 'retail');
                const smallBizSales = sales.filter((s) => s.pricingMode === 'small_business');

                const retailTotal = retailSales.reduce((sum, s) => sum + s.grandTotal, 0);
                const smallBizTotal = smallBizSales.reduce((sum, s) => sum + s.grandTotal, 0);

                return (
                  <div className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-bold text-slate-800">Retail Purchases</span>
                        <span className="font-extrabold text-[#12A84A] font-mono">
                          {formatNaira(retailTotal)}
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-[#12A84A] h-full"
                          style={{
                            width: `${(retailTotal / (retailTotal + smallBizTotal || 1)) * 100}%`,
                          }}
                        />
                      </div>
                      <div className="text-[10px] text-slate-400 mt-1">
                        {retailSales.length} transactions
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-bold text-slate-800">Small Business Wholesale</span>
                        <span className="font-extrabold text-blue-600 font-mono">
                          {formatNaira(smallBizTotal)}
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-[#1769E0] h-full"
                          style={{
                            width: `${(smallBizTotal / (retailTotal + smallBizTotal || 1)) * 100}%`,
                          }}
                        />
                      </div>
                      <div className="text-[10px] text-slate-400 mt-1">
                        {smallBizSales.length} transactions
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-sm">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Discounts & Concessions
              </h3>
              <div className="text-2xl font-black text-amber-600 font-mono mb-1">
                {formatNaira(totalDiscountsGiven)}
              </div>
              <p className="text-xs text-slate-500 mb-4">
                Total markdown applied across all customer checkout baskets.
              </p>
              <div className="p-3 bg-slate-50 rounded-2xl text-[11px] text-slate-600">
                Average discount per transaction:{' '}
                <span className="font-bold font-mono">
                  {formatNaira(totalTransactions ? Math.round(totalDiscountsGiven / totalTransactions) : 0)}
                </span>
              </div>
            </div>

            {/* Discount & Threshold Settings Form */}
            <form
              onSubmit={handleSaveStoreSettings}
              className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-sm space-y-3 text-xs"
            >
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#12A84A]" />
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Discount & Stock Rules
                </h3>
              </div>

              {settingsSavedMsg && (
                <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                  {settingsSavedMsg}
                </div>
              )}

              <label className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-700">Allow Staff Discounts</span>
                <input
                  type="checkbox"
                  checked={allowDiscounts}
                  onChange={(e) => setAllowDiscounts(e.target.checked)}
                  className="w-4 h-4 accent-[#12A84A]"
                />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                    Max % Discount
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={maxPctDiscount}
                    onChange={(e) => setMaxPctDiscount(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                    Max Fixed (₦)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={maxFixedDiscount}
                    onChange={(e) => setMaxFixedDiscount(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                  Low Stock Alert Threshold (Units)
                </label>
                <input
                  type="number"
                  min="1"
                  value={thresholdInput}
                  onChange={(e) => setThresholdInput(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-bold"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 rounded-xl bg-[#071B3A] hover:bg-slate-800 text-white font-bold text-xs transition-colors"
              >
                Save Store Rules
              </button>
            </form>
          </div>

          {/* Stock Movements Log */}
          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
              <History className="w-4 h-4 text-[#1769E0]" />
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Recent Stock & Inventory Movements ({inventoryMovements.length})
              </h3>
            </div>

            <div className="overflow-x-auto max-h-64">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                    <th className="py-2.5 px-4">Date</th>
                    <th className="py-2.5 px-4">Product ID</th>
                    <th className="py-2.5 px-4">Type</th>
                    <th className="py-2.5 px-4 text-right">Qty Changed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {inventoryMovements.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-slate-400">
                        No inventory movements logged yet.
                      </td>
                    </tr>
                  ) : (
                    inventoryMovements.slice(0, 25).map((m) => (
                      <tr key={m.movementId}>
                        <td className="py-2.5 px-4 text-slate-500">
                          {new Date(m.createdAt).toLocaleString('en-NG', {
                            dateStyle: 'short',
                            timeStyle: 'short',
                          })}
                        </td>
                        <td className="py-2.5 px-4 font-mono font-semibold text-slate-800">
                          {products.find((p) => p.productId === m.productId)?.name || m.productId}
                        </td>
                        <td className="py-2.5 px-4 uppercase text-[10px] font-bold text-slate-600">
                          {m.movementType}
                        </td>
                        <td
                          className={`py-2.5 px-4 text-right font-mono font-bold ${
                            m.quantityChanged < 0 ? 'text-red-600' : 'text-[#12A84A]'
                          }`}
                        >
                          {m.quantityChanged > 0 ? `+${m.quantityChanged}` : m.quantityChanged}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Product Modal */}
      <AddProductModal
        isOpen={isAddProductOpen}
        onClose={() => {
          setIsAddProductOpen(false);
          setSelectedProductToEdit(null);
        }}
        productToEdit={selectedProductToEdit}
      />
    </div>
  );
};
