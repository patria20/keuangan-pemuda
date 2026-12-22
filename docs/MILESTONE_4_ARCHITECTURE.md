# MILESTONE 4 — DASHBOARD ARCHITECTURE
## Church Finance Intelligence Platform

**Versi:** `4.0.0`  
**Komponen:** Main Financial Dashboard & Server Data Access Layer

---

## 1. Alur Data & Pemrosesan Finansial Server-Side

```
+-----------------------------------------------------------------------------------+
|                        CLIENT DASHBOARD (App Router UI)                           |
|  - DashboardContainer.tsx (React Client Component)                                |
|  - DashboardFilter.tsx (Period, Fund, Account state)                              |
|  - TrendChart.tsx, ExpenseCategoryChart.tsx, BudgetComparisonWidget.tsx           |
|  - InsightsPanel.tsx (Deterministic Rules Engine Cards)                           |
+-----------------------------------------------------------------------------------+
                                      │
                                      ▼
+-----------------------------------------------------------------------------------+
|                   SERVER-SIDE LOGIC & SERVICE LAYER                               |
|                     DashboardService.ts (Domain Engine)                           |
|                                                                                   |
|  1. assertPermission(role, VIEW_TRANSACTIONS)                                    |
|  2. resolveDateRange(filter, refDate) -> [start, end, label]                     |
|  3. filterTransactions() -> exclude reversed, match period, fund & account        |
|  4. calculateKPIs() -> double-entry rules, income/expense/surplus, MoM diff       |
|  5. generateInsights() -> deterministic rules (deficit, budget limit, restricted) |
+-----------------------------------------------------------------------------------+
                                      │
                                      ▼
+-----------------------------------------------------------------------------------+
|                           PERSISTENCE LAYER                                       |
|  - PostgreSQL via Prisma (Transaction, CashBankAccount, Fund, Budget, Account)   |
|  - Decimal(19, 2) arithmetic for monetary precision                              |
+-----------------------------------------------------------------------------------+
```

---

## 2. Invarian Akuntansi pada Dashboard (ISAK 35)

1. **Pemasukan Kas (`INCOME`):** Hanya menjumlahkan transaksi bertipe `INCOME` yang sah (`isReversed === false`).
2. **Pengeluaran Kas (`EXPENSE`):** Hanya menjumlahkan transaksi bertipe `EXPENSE` yang sah (`isReversed === false`).
3. **Netralitas Transfer:** Transaksi bertipe `TRANSFER` antar rekening kas/bank **tidak pernah** menambah pemasukan atau pengeluaran gereja.
4. **Pemisahan Tabungan Anggota:** Transaksi `SAVINGS_DEPOSIT` diperlakukan sebagai penambahan liabilitas kustodian (Akun `2101`), bukan pemasukan gereja.
5. **Eksklusi Reversal:** Transaksi berstatus `isReversed: true` dikeluarkan dari perhitungan pendapatan dan beban periode berjalan.
