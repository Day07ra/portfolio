/* ==========================================================================
   Portfolio Interactive Engine — Rahma Aulia Azzahra Laeho
   Clean project filenames + per-project SVG data visualizations
   ========================================================================== */

(() => {
  "use strict";

  const EMAIL = "rahmaaulia.laeho@gmail.com";

  const PIPELINES = {
    mpg: {
      stats: [
        { k: "Holdout R2", v: "0.8959" },
        { k: "MAE / RMSE", v: "1.78 / 2.47" },
        { k: "5x3 CV R2", v: "0.8712" },
        { k: "Top Feature", v: "model_year" },
      ],
      flow: "<code>Auto MPG (398)</code> &rarr; Median Impute + One-Hot &rarr; <code>Tuned Random Forest</code>",
      gain: "R2 0.8959 vs 0.8418 Linear Regression",
      baseline: [72, 74, 76, 78, 80, 81, 83, 84.2],
      current: [74, 79, 82, 85, 86.5, 88, 89, 89.6],
    },
    ts: {
      stats: [
        { k: "Window", v: "800 days" },
        { k: "Peak Corr (r)", v: "0.91" },
        { k: "Missing Fixed", v: "83 cells" },
        { k: "Remaining", v: "0 outliers" },
      ],
      flow: "<code>Time Interpolate</code> &rarr; Additive Decompose (p=7) &rarr; <code>Modified Z-Score (MAD)</code>",
      gain: "2-iteration cleaning -> 0 remaining anomalies",
      baseline: [61, 63, 64, 66, 65, 68, 70, 72],
      current: [64, 72, 78, 84, 88, 92, 95, 97],
    },
    sigi: {
      stats: [
        { k: "Faskes Mapped", v: "13 nodes" },
        { k: "Fastest Route", v: "3–7 min" },
        { k: "Priority Top", v: "Score 54" },
        { k: "Complexity", v: "O((V+E)logV)" },
      ],
      flow: "<code>Weighted Graph (Dijkstra)</code> + <code>N-ary Tree (Pre/Post-Order)</code>",
      gain: "Detects Dongi-Dongi isolation in 1 pass",
      baseline: [58, 60, 62, 65, 67, 68, 70, 71],
      current: [65, 73, 80, 86, 90, 93, 95, 96],
    },
  };

  // ------------------------------------------------------------------------
  // Reusable SVG Visualization Builders (100% grounded in report metrics)
  // ------------------------------------------------------------------------
  function svgBars({ items, maxVal, targetVal, accent = "#38bdf8" }) {
    const w = 360;
    const rowH = 19;
    const h = items.length * rowH + 14;
    const labelW = 98;
    const barMaxW = 196;

    const targetLine =
      typeof targetVal === "number"
        ? (() => {
            const tx = labelW + (targetVal / maxVal) * barMaxW;
            return `<line x1="${tx.toFixed(1)}" y1="2" x2="${tx.toFixed(1)}" y2="${h - 4}" stroke="#fbbf24" stroke-width="1.2" stroke-dasharray="3 3" />`;
          })()
        : "";

    const rows = items
      .map((item, idx) => {
        const y = idx * rowH + 6;
        const bw = Math.max(2, (item.val / maxVal) * barMaxW);
        const fill = item.color || (idx === 0 ? "#34d399" : accent);
        return `
          <text x="${labelW - 6}" y="${y + 10}" text-anchor="end" fill="#94a3b8" font-size="9.5" font-family="JetBrains Mono, monospace">${item.label}</text>
          <rect x="${labelW}" y="${y + 1}" width="${barMaxW}" height="11" rx="3" fill="rgba(148,163,184,0.09)" />
          <rect x="${labelW}" y="${y + 1}" width="${bw.toFixed(1)}" height="11" rx="3" fill="${fill}" fill-opacity="0.88" />
          <text x="${labelW + barMaxW + 8}" y="${y + 10}" fill="#f1f5f9" font-size="9.5" font-family="JetBrains Mono, monospace">${item.display || item.val}</text>
        `;
      })
      .join("");

    return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Bar chart visualization">${rows}${targetLine}</svg>`;
  }

  function svgDiverging({ items, minVal, maxVal, midVal = 0 }) {
    const w = 360;
    const rowH = 21;
    const h = items.length * rowH + 16;
    const labelW = 104;
    const trackW = 186;
    const midX = labelW + ((midVal - minVal) / (maxVal - minVal)) * trackW;

    const rows = items
      .map((item, idx) => {
        const y = idx * rowH + 6;
        const px = labelW + ((item.val - minVal) / (maxVal - minVal)) * trackW;
        const x = Math.min(midX, px);
        const bw = Math.max(3, Math.abs(px - midX));
        const fill = item.color || (item.val >= midVal ? "#34d399" : "#f87171");
        return `
          <text x="${labelW - 6}" y="${y + 11}" text-anchor="end" fill="#94a3b8" font-size="9.5" font-family="JetBrains Mono, monospace">${item.label}</text>
          <rect x="${labelW}" y="${y + 2}" width="${trackW}" height="11" rx="3" fill="rgba(148,163,184,0.08)" />
          <rect x="${x.toFixed(1)}" y="${y + 2}" width="${bw.toFixed(1)}" height="11" rx="3" fill="${fill}" fill-opacity="0.88" />
          <text x="${labelW + trackW + 8}" y="${y + 11}" fill="#f1f5f9" font-size="9.5" font-family="JetBrains Mono, monospace">${item.display || item.val}</text>
        `;
      })
      .join("");

    return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Diverging comparison chart">
      ${rows}
      <line x1="${midX.toFixed(1)}" y1="2" x2="${midX.toFixed(1)}" y2="${h - 6}" stroke="rgba(241,245,249,0.45)" stroke-width="1.2" stroke-dasharray="3 2" />
    </svg>`;
  }

  function svgTimeSeries({ raw, clean, tags }) {
    const w = 360;
    const h = 92;
    const padX = 12;
    const padY = 12;
    const min = Math.min(...raw, ...clean) - 4;
    const max = Math.max(...raw, ...clean) + 4;
    const toPts = (arr) =>
      arr
        .map((v, i) => {
          const x = padX + (i / (arr.length - 1)) * (w - padX * 2);
          const y = h - 22 - ((v - min) / (max - min)) * (h - 22 - padY);
          return `${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(" ");

    const pills = tags
      .map((t, i) => {
        const x = 12 + i * 116;
        return `<text x="${x}" y="${h - 4}" fill="#94a3b8" font-size="8.8" font-family="JetBrains Mono, monospace">${t}</text>`;
      })
      .join("");

    return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Time-series anomaly cleaning chart">
      <line x1="10" y1="${h - 20}" x2="${w - 10}" y2="${h - 20}" stroke="rgba(148,163,184,0.16)" stroke-width="1" />
      <polyline fill="none" stroke="#f87171" stroke-opacity="0.65" stroke-width="1.5" stroke-dasharray="3 3" points="${toPts(raw)}" />
      <polyline fill="none" stroke="#38bdf8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" points="${toPts(clean)}" />
      ${pills}
    </svg>`;
  }

  function svgFlow({ nodes, bidirectional = false, footer = "" }) {
    const w = 360;
    const h = footer ? 92 : 76;
    const count = nodes.length;
    const gap = 14;
    const boxW = (w - 16 - gap * (count - 1)) / count;

    const shapes = nodes
      .map((n, i) => {
        const x = 8 + i * (boxW + gap);
        const y = 12;
        const border = n.accent || "#38bdf8";
        const arrow =
          i < count - 1
            ? `<line x1="${(x + boxW + 2).toFixed(1)}" y1="34" x2="${(x + boxW + gap - 2).toFixed(1)}" y2="34" stroke="#818cf8" stroke-width="1.6" />
               <polygon points="${(x + boxW + gap - 2).toFixed(1)},34 ${(x + boxW + gap - 6).toFixed(1)},31 ${(x + boxW + gap - 6).toFixed(1)},37" fill="#818cf8" />
               ${
                 bidirectional
                   ? `<polygon points="${(x + boxW + 2).toFixed(1)},34 ${(x + boxW + 6).toFixed(1)},31 ${(x + boxW + 6).toFixed(1)},37" fill="#34d399" />`
                   : ""
               }`
            : "";

        return `
          <rect x="${x.toFixed(1)}" y="${y}" width="${boxW.toFixed(1)}" height="44" rx="7" fill="rgba(15,22,36,0.95)" stroke="${border}" stroke-opacity="0.55" stroke-width="1.2" />
          <text x="${(x + boxW / 2).toFixed(1)}" y="${y + 18}" text-anchor="middle" fill="#f1f5f9" font-size="9.2" font-weight="600" font-family="JetBrains Mono, monospace">${n.title}</text>
          <text x="${(x + boxW / 2).toFixed(1)}" y="${y + 33}" text-anchor="middle" fill="#94a3b8" font-size="8.2" font-family="JetBrains Mono, monospace">${n.sub}</text>
          ${arrow}
        `;
      })
      .join("");

    const footerEl = footer
      ? `<text x="180" y="${h - 6}" text-anchor="middle" fill="#34d399" font-size="8.8" font-family="JetBrains Mono, monospace">${footer}</text>`
      : "";

    return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Architecture and pipeline diagram">${shapes}${footerEl}</svg>`;
  }

  function renderProjectViz(viz) {
    if (!viz) return "";
    let graphic = "";
    if (viz.type === "bars") graphic = svgBars(viz);
    else if (viz.type === "diverging") graphic = svgDiverging(viz);
    else if (viz.type === "timeseries") graphic = svgTimeSeries(viz);
    else if (viz.type === "flow") graphic = svgFlow(viz);

    return `
      <div class="project-viz">
        <div class="project-viz__head">
          <span>${viz.title}</span>
          <strong>${viz.highlight}</strong>
        </div>
        ${graphic}
      </div>
    `;
  }

  // ------------------------------------------------------------------------
  // Projects Data (Cleaned filenames + bespoke visualizations)
  // ------------------------------------------------------------------------
  const PROJECTS = [
    {
      id: "auto-mpg-rf",
      category: "ml",
      categoryLabel: "ML & Modeling",
      badge: "REGRESSION",
      title: "Auto MPG Fuel Efficiency Prediction & Iterative ML Pipeline",
      summary:
        "End-to-end exploratory analysis, VIF multicollinearity diagnostics, and 6-model regression benchmark on the UCI Auto MPG dataset (398 vehicles, 1970–1982).",
      metrics: [
        { val: "0.8959", lbl: "Holdout Test R²" },
        { val: "1.781 mpg", lbl: "Test MAE (RF Tuned)" },
      ],
      tags: ["Python", "Scikit-learn", "Random Forest", "GridSearchCV", "VIF"],
      reportFile: "Auto_MPG_Fuel_Efficiency_ML.pdf",
      viz: {
        type: "bars",
        title: "6-Model Test R² Benchmark",
        highlight: "Target >= 0.85",
        maxVal: 1.0,
        targetVal: 0.85,
        items: [
          { label: "Random Forest", val: 0.8958, display: "0.896" },
          { label: "Grad. Boost", val: 0.8877, display: "0.888" },
          { label: "KNN", val: 0.8857, display: "0.886" },
          { label: "Lasso", val: 0.8466, display: "0.847", color: "#818cf8" },
          { label: "Ridge", val: 0.8427, display: "0.843", color: "#818cf8" },
          { label: "Linear Reg.", val: 0.8418, display: "0.842", color: "#818cf8" },
        ],
      },
      caseStudy: {
        problem:
          "Fuel efficiency (mpg) exhibits nonlinear relationships and severe multicollinearity among engine size variables (displacement VIF = 23.01, weight VIF = 10.80, cylinders VIF = 10.70), destabilizing naive linear models.",
        architecture:
          "Raw Excel (398x9) -> Median Impute (6 HP nulls) -> Brand Cleanup (37->30) -> One-Hot Origin -> 80/20 Stratified Split -> 6-Model 5-Fold CV -> GridSearchCV RF",
        approach: [
          "Standardized 8 inconsistent car brand typos/abbreviations and evaluated log transforms that cut horsepower skewness from 1.106 to 0.379.",
          "Benchmarked Linear Regression, Ridge, Lasso, KNN, Random Forest, and Gradient Boosting; selected Random Forest via 5-fold CV R² (0.8495) without touching the holdout set.",
          "Tuned hyperparameters (max_depth=8, min_samples_leaf=2, n_estimators=200), lifting CV R² to 0.8554 and achieving 0.8712 ± 0.0287 on 5x3 Repeated K-Fold CV.",
        ],
        impact:
          "Reached 0.8959 test R² (RMSE 2.470 mpg) with permutation importance identifying model_year (0.2513) and displacement (0.2104) as top drivers.",
      },
    },
    {
      id: "sales-ols-diagnostics",
      category: "ml",
      categoryLabel: "ML & Modeling",
      badge: "OLS + STATS",
      title: "Monthly Product Sales Regression & Classical Assumption Audit",
      summary:
        "Multiple linear regression modeling promotion spend, salesforce size, and pricing across 100 monthly records, cross-verified manually via deviation-score normal equations.",
      metrics: [
        { val: "94.40%", lbl: "Test Prediction Accuracy" },
        { val: "0.8857", lbl: "Model R² (F = 248.0)" },
      ],
      tags: ["Python", "Statsmodels", "SciPy", "OLS", "Cook's Distance"],
      reportFile: "Monthly_Sales_Multiple_Regression_OLS.pdf",
      viz: {
        type: "diverging",
        title: "Standardized Beta Effect (Y)",
        highlight: "MAPE 5.60% (Test)",
        minVal: -0.8,
        maxVal: 0.9,
        midVal: 0,
        items: [
          { label: "Sales Team (X2)", val: 0.717, display: "+0.717", color: "#34d399" },
          { label: "Promo Cost (X1)", val: 0.409, display: "+0.409", color: "#38bdf8" },
          { label: "Price (X3)", val: -0.444, display: "-0.444", color: "#f87171" },
        ],
      },
      caseStudy: {
        problem:
          "Management needed quantified marginal effects of promotion budget (X1), salesforce headcount (X2), and product price (X3) on monthly unit sales (Y) with statistically valid inference.",
        architecture:
          "100x5 Dataset -> IQR & Z-Score Check -> OLS Fit (Y = 264.073 + 5.804X1 + 11.382X2 - 1.476X3) -> Manual Deviation-Score Matrix Verification -> Assumption & Holdout Suite",
        approach: [
          "Verified exact agreement (np.allclose = True) between Statsmodels OLS and manual normal equations solved via np.linalg.solve.",
          "Standardized variables to z-scores, proving salesforce headcount had the strongest impact (beta = 0.717), followed by price (-0.444) and promotion (0.409).",
          "Ran influence diagnostics (studentized residuals, leverage, Cook's distance) and full classical tests: Breusch-Pagan (p = 0.3912), Durbin-Watson (1.648), and VIF (~1.00).",
        ],
        impact:
          "Achieved 5.60% MAPE (94.40% accuracy) and R² = 0.9028 on the 20-sample test split, with 84% of predictions within 10% error.",
      },
    },
    {
      id: "cnn-vegetable-recipe-db",
      category: "db",
      categoryLabel: "Databases & Viz",
      badge: "THESIS REVIEW · DB",
      title: "Thesis Review: CNN Vegetable Recognition & Recipe DB Architecture",
      summary:
        "Database Systems review of Muhamad Rendi's (2023) MobileNet CNN thesis (14 classes, Top-5 recipes). While the thesis built the CNN model, I modeled the 4-entity ERD, SQL relational schema, 19-attribute data dictionary, and 5 AI/DB extensions.",
      metrics: [
        { val: "4 Entities", lbl: "ERD & 19-Attr Data Dict" },
        { val: "+5 Ext.", lbl: "Proposed AI & DB Upgrades" },
      ],
      tags: ["Thesis Review", "ERD Modeling", "Relational DB", "Data Dictionary", "CNN / MobileNet"],
      reportFile: "CNN_Vegetable_Recipe_DB_Review.pdf",
      viz: {
        type: "flow",
        title: "Reviewed AI -> Modeled Relational DB Flow",
        highlight: "4 Tables · 19 Cols · +5 Ext.",
        nodes: [
          { title: "MobileNet*", sub: "Reviewed Thesis", accent: "#34d399" },
          { title: "Admin/User", sub: "Auth + Catalog", accent: "#38bdf8" },
          { title: "Resep Table", sub: "7 Attr + FK", accent: "#818cf8" },
          { title: "Rekomendasi", sub: "nilai_cosine", accent: "#34d399" },
        ],
        footer: "*Orig. CNN (Rendi, 2023) | My Work: 1:M ERD, SQL Types, Data Dict & 5 Extensions",
      },
      caseStudy: {
        problem:
          "Reviewed Muhamad Rendi's (2023) Informatika thesis on MobileNet CNN vegetable classification and cosine-similarity recipe matching, focusing on how the AI pipeline must be backed by a normalized, low-latency relational database schema.",
        architecture:
          "[Original Thesis] Mobile Photo -> MobileNet CNN (14 Classes) -> API -> [My DB Design] admin(1:M)->resep(1:M)->rekomendasi(nilai_cosine FLOAT) <-(M:1)user",
        approach: [
          "Translated the thesis's mobile CNN workflow into a 4-entity ERD (admin, user, resep, rekomendasi) with explicit 1:M cardinalities (mengelola, mencari rekomendasi, and resep-to-rekomendasi).",
          "Transformed the ERD into a physical Relational Model Schema with PK/FK constraints and concrete SQL data types (VARCHAR(10/50/100/255), TEXT, FLOAT) across 19 documented attributes in a formal Data Dictionary (Kamus Data).",
          "Modeled the rekomendasi entity with FLOAT nilai_cosine and denormalized nama_resep so mobile clients can render Top-5 ranked recipes in real time without expensive runtime joins.",
        ],
        contributions: [
          "Clarified System Boundary: Separated the reviewed study's MobileNet classifier (Adam lr=0.0001, 100% test accuracy) from our group's Database Systems deliverables (ERD, Skema Relasional, and 19-attribute Kamus Data).",
          "Architectural Upgrades Proposed: (1) Benchmark EfficientNet & Inception with wider hyperparameter tuning; (2) Upgrade single-label CNN to Object Detection for multi-ingredient photo frames.",
          "Schema & Product Upgrades Proposed: (3) Expand dataset beyond 14 vegetables to meat/chicken/eggs; (4) Enrich tabel resep with nutritional attribute columns; (5) Add UI dish-type filters (e.g., soupy vs. fried) before querying.",
        ],
        impact:
          "Delivered a complete relational storage blueprint and 5 actionable engineering extensions bridging deep-learning inference with scalable database design (Kelompok VII Database Systems Review, May 2026).",
      },
    },
    {
      id: "sigi-emergency-routing",
      category: "algo",
      categoryLabel: "Algorithms & Systems",
      badge: "DISASTER TECH",
      title: "Sigi M6.7 Earthquake Emergency Routing & Priority System",
      summary:
        "Dual-structure computational prototype mapping medical evacuation routes with Dijkstra's algorithm and village disaster severity via recursive N-ary tree traversal.",
      metrics: [
        { val: "13 Faskes", lbl: "Dynamic Health Facilities" },
        { val: "O((V+E)logV)", lbl: "Min-Heap Dijkstra" },
      ],
      tags: ["Python", "Weighted Graph", "Dijkstra", "N-ary Tree", "Recursion"],
      reportFile: "Sigi_Earthquake_Routing_Graph_Tree.pdf",
      viz: {
        type: "bars",
        title: "N-ary Tree Village Severity Score",
        highlight: "Dongi-Dongi: Isolated",
        maxVal: 60,
        targetVal: 30,
        items: [
          { label: "Kamarora B", val: 54, display: "54 (HIGH)", color: "#f87171" },
          { label: "Uwenuni", val: 54, display: "54 (HIGH)", color: "#f87171" },
          { label: "Kamarora A", val: 38, display: "38 (HIGH)", color: "#fbbf24" },
          { label: "Bakubakulu", val: 5, display: "5 (LOW)", color: "#38bdf8" },
          { label: "Tongoa", val: 0, display: "0 (5m Faskes)", color: "#34d399" },
        ],
      },
      caseStudy: {
        problem:
          "Following the 16 June 2026 M6.7 earthquake in Sigi Regency (Central Sulawesi), damaged bridges and landslides in Palolo and Nokilalaki required rapid medical routing and objective village triage.",
        architecture:
          "BPJS Faskes + BPBD Field Data -> Adjacency-List Weighted Graph (Dijkstra + heapq) & 3-Level N-ary Tree (Kabupaten -> Kecamatan -> Desa) -> Closure Simulator",
        approach: [
          "Modeled 6 affected villages and 13 dynamic BPJS health facilities in an adjacency-list weighted graph, routing villages like Tongoa (5 min) and Uwenuni (7 min) to local Puskesmas.",
          "Simulated the Trans Napu landslide via remove_edge, mathematically proving Dongi-Dongi lost access to all 13 facilities (triggering airlift TRC recommendations).",
          "Built DesaNode N-ary tree with pre-order/post-order recursive aggregation and weighted severity scoring (5x heavy injury, 3x heavy damage, 2x light injury, 1x light damage).",
        ],
        impact:
          "Aggregated 18 heavily damaged homes, 12 heavy injuries, and 41 minor injuries across Sigi, pinpointing Kamarora B and Uwenuni (score 54) as top emergency priorities.",
      },
    },
    {
      id: "webserver-timeseries",
      category: "eda",
      categoryLabel: "EDA & Civic",
      badge: "TIME SERIES",
      title: "Web Server Time-Series Quality Audit & Anomaly Detection",
      summary:
        "800-day multivariate monitoring pipeline comparing raw IQR against Modified Z-Score (MAD) on additive decomposition residuals across request, CPU, memory, and latency metrics.",
      metrics: [
        { val: "800 days", lbl: "Daily Observations" },
        { val: "r = 0.91", lbl: "Request–CPU Correlation" },
      ],
      tags: ["Python", "Pandas", "Statsmodels", "Modified Z-Score", "ACF"],
      reportFile: "Web_Server_TimeSeries_Anomaly_EDA.pdf",
      viz: {
        type: "timeseries",
        title: "Raw Outliers vs MAD-Cleaned Trend",
        highlight: "2 Iters · 0 Remaining",
        raw: [505, 560, 810, 540, 520, 410, 610, 680, 960, 675, 730, 860],
        clean: [505, 560, 548, 540, 520, 535, 610, 680, 670, 675, 730, 825],
        tags: ["Req-CPU r=0.91", "Req-Mem r=0.87", "Lag-7 ACF Cycle"],
      },
      caseStudy: {
        problem:
          "Raw monitoring metrics contain trend growth and 7-day weekend seasonality that distort naive IQR outlier checks and break downstream forecasting when missing values or duplicate dates occur.",
        architecture:
          "815 Raw Rows -> Deduplicate (800 Days) -> Date-Gap Audit -> Time Interpolation (83 Nulls) -> Additive Decompose (period=7) -> Iterative Residual MAD Cleaning",
        approach: [
          "Eliminated 15 duplicate rows, verified 0 missing calendar dates across Jan 2023 – Mar 2025, and imputed 83 missing values with time-based interpolation.",
          "Demonstrated that Modified Z-Score (|z| > 3.5) on 7-day additive decomposition residuals reliably isolates injected anomalies without false positives from trend width.",
          "Executed 2-iteration cleaning until 0 outliers remained, then analyzed 7d/30d rolling means, lag-30 ACF seasonality spikes, and Pearson correlations.",
        ],
        impact:
          "Restored 100% series integrity and quantified strong positive coupling between traffic volume and CPU (r = 0.91) and memory load (r = 0.87).",
      },
    },
    {
      id: "parigi-education-equity",
      category: "eda",
      categoryLabel: "EDA & Civic",
      badge: "CIVIC ANALYTICS",
      title: "Primary Education Inequality Analysis — Parigi Moutong",
      summary:
        "Multi-source data science study integrating Dapodik, BPS PODES, and Rapor Pendidikan across 23 sub-districts (2023–2025) to detect teacher shortages and instability.",
      metrics: [
        { val: "23 Kec.", lbl: "Sub-Districts Audited" },
        { val: "4.85 vs 9.75", lbl: "Teacher/School Ratio Gap" },
      ],
      tags: ["Data Integration", "Feature Eng.", "Trend Analysis", "Storytelling"],
      reportFile: "Parigi_Moutong_Education_Inequality_DS.pdf",
      viz: {
        type: "diverging",
        title: "Teacher/School Ratio Extremes",
        highlight: "71.9% Female Teachers",
        minVal: 0,
        maxVal: 11,
        midVal: 7.2,
        items: [
          { label: "Kec. Torue", val: 9.75, display: "9.75 (Surplus)", color: "#38bdf8" },
          { label: "Kec. Parigi", val: 9.15, display: "9.15 (Surplus)", color: "#38bdf8" },
          { label: "Kec. Ampibabo", val: 7.62, display: "7.62 (Stable)", color: "#34d399" },
          { label: "Kec. Bolano", val: 5.73, display: "5.73 (Crisis)", color: "#f87171" },
          { label: "Kec. Sidoan", val: 4.85, display: "4.85 (Crisis)", color: "#f87171" },
        ],
      },
      caseStudy: {
        problem:
          "Disparities in teacher allocation across Parigi Moutong's 23 sub-districts created 'education deserts' alongside overstaffed zones, undermining equitable access to primary schooling.",
        architecture:
          "Dapodik + BPS PODES + Rapor Pendidikan -> Join (Kecamatan, Period) -> Engineer Teacher/School Ratio & Std Dev Stability -> 5-Period Strategic Classification",
        approach: [
          "Merged three institutional datasets across five academic semesters (2023/2024 Ganjil through 2025/2026 Ganjil) and transformed wide tables into long format.",
          "Computed per-sub-district mean teacher-to-school ratios and temporal standard deviation to separate structural shortages from staffing volatility.",
          "Identified gender workforce composition (71.9% female teachers) to inform remote-area placement safety and accessibility policy.",
        ],
        impact:
          "Flagged chronic crisis areas (Sidoan 4.85, Bolano 5.73), surplus candidates for redeployment (Torue 9.75, Parigi 9.15), and unstable districts (Palasa, Taopa, Torue).",
      },
    },
    {
      id: "osn-feature-engineering",
      category: "ml",
      categoryLabel: "ML & Modeling",
      badge: "FEATURE ENG.",
      title: "Feature Engineering Blueprint — OSN Mathematics 2025",
      summary:
        "Structured feature extraction and Chi-Square filter selection pipeline transforming noisy text and high-cardinality geographic attributes across 115 national Olympiad participants.",
      metrics: [
        { val: "115 Rows", lbl: "National Participants" },
        { val: "3 New Features", lbl: "Extracted & Encoded" },
      ],
      tags: ["Feature Extraction", "Chi-Square", "Text Parsing", "Ordinal Encoding"],
      reportFile: "OSN_Math_2025_Feature_Engineering.pdf",
      viz: {
        type: "flow",
        title: "Extraction & Chi-Square Selection",
        highlight: "115x9 -> ML Matrix",
        nodes: [
          { title: "Provinsi", sub: "34 -> 6 Region", accent: "#38bdf8" },
          { title: "Sekolah", sub: "Negeri/Swasta", accent: "#818cf8" },
          { title: "Medali", sub: "Ordinal 1..5", accent: "#fbbf24" },
          { title: "Chi-Sq x²", sub: "Kelas+Wilayah", accent: "#34d399" },
        ],
        footer: "Text Parsing + Categorical Grouping -> Low-Noise Predictors",
      },
      caseStudy: {
        problem:
          "Raw Kaggle OSN 2025 data was dominated by high-cardinality strings (34 provinces, 115 unique school names) and ordinal text labels unsuitable for direct ML training.",
        architecture:
          "Raw Kaggle Table (115x9) -> Region Grouping (Wilayah) + School Keyword Parsing (Negeri/Swasta) + Ordinal Medal Encoding (1–5) -> Chi-Square Filter Selection",
        approach: [
          "Reduced 34 province categories into 6 macro-regions (Jawa, Sumatera, Kalimantan, Sulawesi, Maluku & Papua, Bali & Nusa Tenggara) to prevent overfitting.",
          "Parsed school-name substrings ('SMPN', 'MTSN', 'Sekolah Indonesia') to extract school governance status (Negeri vs Swasta).",
          "Applied Chi-Square (x²) filter testing against medal outcome, validating Grade Level (Kelas 7 vs 8) and Region (Wilayah) as high-signal predictors.",
        ],
        impact:
          "Converted an unstructured text-heavy competition table into a compact, ML-ready feature matrix preserving domain signal.",
      },
    },
    {
      id: "man2-youth-socialization",
      category: "eda",
      categoryLabel: "EDA & Civic",
      badge: "CIVIC OUTREACH",
      title: "MAN 2 Yogyakarta Youth Socialization & Pre/Post-Test Evaluation",
      summary:
        "Educational outreach project ('Membangun Generasi Emas: Menelaah Pernikahan Dini Melalui Lensa Pancasila') measuring cognitive gains across 29 high school students.",
      metrics: [
        { val: "29 Students", lbl: "Class X & XI Evaluated" },
        { val: "Pre/Post", lbl: "Cognitive Assessment" },
      ],
      tags: ["Program Ops", "Pre/Post-Test", "Impact Analysis", "Teamwork"],
      reportFile: "MAN2_Yogyakarta_Socialization_Report.pdf",
      viz: {
        type: "flow",
        title: "Outreach & Cognitive Eval Flow",
        highlight: "29 Students · May 2026",
        nodes: [
          { title: "Proposal", sub: "Permit MAN 2", accent: "#818cf8" },
          { title: "Pre-Test", sub: "09:00–09:15", accent: "#38bdf8" },
          { title: "Session", sub: "Material+Q&A", accent: "#fbbf24" },
          { title: "Post-Test", sub: "29 Evaluated", accent: "#34d399" },
        ],
        footer: "Health Risks · Pancasila Ethics · DP3AKB · Generasi Emas 2045",
      },
      caseStudy: {
        problem:
          "Limited awareness of the health, educational, and socioeconomic risks of early marriage among teenagers requires structured school-based outreach with measurable learning outcomes.",
        architecture:
          "Proposal & School Permit -> Pre-Test Baseline -> Interactive Pancasila Session & Q&A -> Post-Test Assessment -> Quantitative Evaluation Report",
        approach: [
          "Managed formal administration, institutional correspondence, and school permitting with MAN 2 Yogyakarta for a 7-person Data Science team.",
          "Designed structured pre-test and post-test instruments covering physical/mental health risks, Pancasila values, and DP3AKB institutional roles.",
          "Operated presentation & AV systems during the 22 May 2026 session and analyzed pre/post comprehension improvements across 29 student participants.",
        ],
        impact:
          "Demonstrated measurable post-session comprehension gains and delivered an end-to-end documented civic outreach report with video & attendance records.",
      },
    },
    {
      id: "adaptive-music-dll",
      category: "algo",
      categoryLabel: "Algorithms & Systems",
      badge: "DATA STRUCTURES",
      title: "Adaptive Music Playlist Engine (Double Linked List + GUI)",
      summary:
        "Desktop music player built with Python and Tkinter backed by a custom Double Linked List supporting stable preference reordering, block album moves, and playlist merging.",
      metrics: [
        { val: "O(1) Link", lbl: "Pointer Insert / Delete" },
        { val: "4 Ops", lbl: "Adaptive Playlist Rules" },
      ],
      tags: ["Python", "Double Linked List", "Tkinter GUI", "Stable Reorder"],
      reportFile: "Adaptive_Playlist_Double_Linked_List.pdf",
      viz: {
        type: "flow",
        title: "Double Linked List Pointer Chain",
        highlight: "prev <-> next · Stable",
        bidirectional: true,
        nodes: [
          { title: "L01 · Pref 7", sub: "drunk text", accent: "#34d399" },
          { title: "L02 · Pref 5", sub: "pick up...", accent: "#38bdf8" },
          { title: "L03 · Pref 4", sub: "closure", accent: "#38bdf8" },
          { title: "A01 · Pref 3", sub: "Energetic", accent: "#818cf8" },
        ],
        footer: "_stable_reorder() walks prev pointers without O(n) array shifts",
      },
      caseStudy: {
        problem:
          "Dynamic music playlists require frequent mid-list insertions, contiguous album relocations, and backward traversal after play-count updates without O(n) array shifting.",
        architecture:
          "SongNode (prev/next pointers + preference score) -> AdaptivePlaylist DLL Engine -> Pastel Tkinter Treeview & Media Controls",
        approach: [
          "Implemented _stable_reorder using backward prev-pointer traversal so frequently played tracks rise in priority while preserving relative order on ties.",
          "Built pointer-level track insertion after a target song (sisipkan_lagu_syarat_a), deletion, contiguous album-block relocation (pindah_album_syarat_c), and sorted merge.",
          "Wrapped the linked-list engine in a custom pastel-themed Tkinter GUI with real-time Treeview table updates and playback controls.",
        ],
        impact:
          "Eliminated array-shift overhead for playlist mutations while delivering an interactive desktop player demonstrating all four adaptive operations.",
      },
    },
    {
      id: "rsud-blood-stock-c",
      category: "algo",
      categoryLabel: "Algorithms & Systems",
      badge: "C SYSTEM",
      title: "Blood Stock & Donor Eligibility Screening System (RSUD Anuntaloko)",
      summary:
        "Console healthcare utility written in C for UTD RSUD Anuntaloko (Parigi Moutong) automating blood-bag inventory tracking and rule-based donor eligibility screening.",
      metrics: [
        { val: "C99", lbl: "Structured C Program" },
        { val: "UTD RSUD", lbl: "Regional Blood Bank" },
      ],
      tags: ["C Language", "Structs & Arrays", "Donor Screening", "Inventory Logic"],
      reportFile: "RSUD_Anuntaloko_Blood_Stock_C.docx",
      viz: {
        type: "flow",
        title: "Donor Screening & Stock Pipeline",
        highlight: "PMI / WHO Guidelines",
        nodes: [
          { title: "Donor Data", sub: "Age/Weight/Hb", accent: "#38bdf8" },
          { title: "Screening", sub: "Rule Engine", accent: "#fbbf24" },
          { title: "Inventory", sub: "A / B / AB / O", accent: "#34d399" },
          { title: "Alert", sub: "Low-Stock Log", accent: "#f87171" },
        ],
        footer: "Automated eligibility validation + real-time blood unit ledger",
      },
      caseStudy: {
        problem:
          "Regional blood transfusion units face stock visibility gaps and manual screening errors when validating donor eligibility criteria against PMI/WHO standards.",
        architecture:
          "Donor Input & Validation -> Eligibility Screening Rules -> Blood-Type Inventory Ledger -> Stock Alert & Reporting Menu",
        approach: [
          "Modeled blood-type stock records and donor profiles using structured data types and modular control flow in C.",
          "Encoded medical screening thresholds (age, weight, hemoglobin/health checks) to automatically accept or defer prospective donors.",
          "Implemented real-time stock updates and low-inventory status checks across blood groups.",
        ],
        impact:
          "Delivered a lightweight, reproducible digital prototype tailored to the operational workflow of UTD RSUD Anuntaloko in Parigi Moutong.",
      },
    },
    {
      id: "mysql-logistics-psb",
      category: "db",
      categoryLabel: "Databases & Viz",
      badge: "SQL & ERD",
      title: "Fuel Distribution & School Admissions Relational Schemas",
      summary:
        "Conceptual ERD modeling, 3NF relational transformation, schema critique, and MySQL DDL/DML implementation for Depot-to-SPBU energy logistics and web-based student admissions.",
      metrics: [
        { val: "9 & 7 Tables", lbl: "Normalized Schemas" },
        { val: "MySQL", lbl: "Verified DDL + JOINs" },
      ],
      tags: ["MySQL", "ERD Modeling", "DDL / DML", "Data Integrity"],
      reportFile: "Fuel_Logistics_and_PSB_MySQL_Schemas.pdf",
      viz: {
        type: "flow",
        title: "Normalized Relational Architecture",
        highlight: "7 BBM + 9 PSB Tables",
        nodes: [
          { title: "Depot / BBM", sub: "1:N Supply", accent: "#38bdf8" },
          { title: "Truk", sub: "1 Fuel Rule", accent: "#fbbf24" },
          { title: "Pengiriman", sub: "5 FKs Logged", accent: "#818cf8" },
          { title: "SPBU", sub: "Retail Stock", accent: "#34d399" },
        ],
        footer: "+ PSB Jatinom: CHAR(16) UNIQUE NIK · Dynamic Views · Audit Triggers",
      },
      caseStudy: {
        problem:
          "Both fuel depot-to-SPBU logistics and manual school admissions suffered from data redundancy, inconsistent column naming, missing PK/FK constraints, and weak business-rule enforcement.",
        architecture:
          "Business Rules -> Annotated ERD -> Relational Model & Data Dictionary -> MySQL DDL (PK/FK/CHAR/ENUM) + DML & Multi-Table JOIN Queries",
        approach: [
          "Designed a 7-table Depot–Perusahaan–BBM–Truk–Pegawai–SPBU–Pengiriman schema enforcing single-fuel-type exclusivity per tanker truck.",
          "Audited and refactored a 9-table student admissions database (psb_jatinom): fixed space-containing column names, enforced CHAR(16) UNIQUE on NIK, replaced static total_nilai with dynamic views, and fixed PK mistakes on tahun_ajaran.",
          "Proposed MySQL trigger-based audit trails (log_perubahan) to track status changes across admissions and document verification.",
        ],
        impact:
          "Executed clean MySQL CREATE, INSERT, and multi-table JOIN queries producing verified relational outputs.",
      },
    },
    {
      id: "smartcity-sales-viz",
      category: "db",
      categoryLabel: "Databases & Viz",
      badge: "DATA VIZ",
      title: "Smart City Traffic Dashboard & Sales Visualization Redesign",
      summary:
        "Visual analytics case studies transforming cluttered 3D sales charts, 200-student academic datasets, and 1-year urban traffic telemetry into clear, zero-baseline visual systems.",
      metrics: [
        { val: "3 Studies", lbl: "Retail, Edu & Smart City" },
        { val: "Zero-Bias", lbl: "Visual Integrity Audit" },
      ],
      tags: ["Data Visualization", "Dashboard Design", "Perception", "Smart City"],
      reportFile: "Smart_City_and_Sales_Data_Visualization.docx",
      viz: {
        type: "flow",
        title: "3-Domain Visual Integrity Redesign",
        highlight: "Zero-Baseline · Sequential",
        nodes: [
          { title: "Retail Sales", sub: "3D -> 2D Trend", accent: "#38bdf8" },
          { title: "200 Students", sub: "5-Var Profile", accent: "#818cf8" },
          { title: "Smart City", sub: "GPS + Weather", accent: "#34d399" },
        ],
        footer: "Eliminated 10-color 3D clutter; added basemap + interactive tooltips",
      },
      caseStudy: {
        problem:
          "Legacy 3D 10-color bar charts obscured 2023–2024 chocolate sales trends, while raw GPS/congestion/weather traffic logs lacked a centralized dashboard for city bottleneck intervention.",
        architecture:
          "Raw Metrics & Prototypes -> Visual Critique (3D Distortion / Color Overload) -> Sequential Palettes, Zero-Baseline Axes & Spatial Map Layering",
        approach: [
          "Redesigned PT Industri Coklat Utama's 3D 10-color charts into clean 2D small-multiples/line layouts for rapid executive trend reading.",
          "Profiled 200 university student records across GPA (IPK), study hours, attendance, and satisfaction before modeling.",
          "Specified a Smart City traffic dashboard integrating sequential color scales, zero-baseline bars, interactive tooltips, and basemap layers for accident hotspot response.",
        ],
        impact:
          "Produced actionable visual standards and congestion/weather correlation frameworks for management and municipal decision-makers.",
      },
    },
  ];

  const ARTICLES = [
    {
      id: "inferential-stats-r",
      date: "Jun 2026",
      readTime: "12-Chapter Lab",
      tag: "R & Statistics",
      pptFile: "slides/Inferential_Statistics_R_Practicum.pptx",
      title: "Inferential Statistics & Regression Practicum in R",
      excerpt:
        "Comprehensive 140+ page R practicum covering probability distributions, Z/t tests, One-Way & Two-Way ANOVA (Tukey HSD), Pearson/Spearman correlation, and multiple regression.",
      body: [
        "Compiled across 12 practical chapters (Inferential_Statistics_R_Practicum.pptx) under the Statistics Inferential practicum using R.",
        "Covers Binomial & Poisson modeling (dbinom/dpois), Shapiro-Wilk normality checks, independent & paired t-tests, One-Way & Two-Way ANOVA with Tukey HSD post-hoc comparisons (e.g., Red Clover growth and battery lifespan experiments), and simple/multiple linear regression with 95% confidence & prediction intervals.",
        "Every chapter pairs R implementation with formal hypothesis formulation (H0/H1), p-value evaluation, QQ-plot residual diagnostics, and statistical conclusions.",
      ],
    },
    {
      id: "overclock-tech-pos-crm",
      date: "2025",
      readTime: "Case Study",
      tag: "POS & CRM Analytics",
      pptFile: "slides/Overclock_Tech_POS_CRM_Analytics.pptx",
      title: "E-Commerce Sales & Loyalty Audit: Overclock Tech (POS + CRM)",
      excerpt:
        "Merging Point-of-Sale transactions and CRM survey records, removing 20% invalid rows, and uncovering Rp 55.46M in valid revenue with 90% repeat-purchase loyalty.",
      body: [
        "Integrated 25 Point-of-Sale (POS) transaction records with CRM satisfaction surveys for Overclock Tech (Jan–Feb 2024) in Overclock_Tech_POS_CRM_Analytics.pptx.",
        "Audited data quality and removed 5 invalid records (20%: 2 Pending, 2 Cancelled, and missing customer/date records) before computing validated metrics on the 20 clean transactions.",
        "Findings: Rp 55,465,000 total valid revenue led by Electronics (67.25%, driven by Lenovo/Asus/Acer laptops), Bandung as top city (Rp 17.75M), 4.3/5 product quality, 4.6/5 service satisfaction, and 90% repeat-buyer loyalty.",
      ],
    },
    {
      id: "ten-charts-data-science",
      date: "2025",
      readTime: "Visual Guide",
      tag: "Data Visualization",
      pptFile: "slides/Data_Visualization_10_Charts_Guide.pptx",
      title: "10 Essential Chart Types in Data Science & When to Use Them",
      excerpt:
        "From Parallel Coordinates and Choropleth Maps to Bullet Graphs, Funnel Charts, and Sunburst hierarchies—mapping visual encodings to analytical tasks.",
      body: [
        "Summarized from Data_Visualization_10_Charts_Guide.pptx: a practical taxonomy of 10 analytical visualizations and their statistical roles.",
        "Covers bivariate correlation (Scatter Plot), five-number summaries & outliers (Box Plot), high-dimensional multivariate comparison (Parallel Coordinates), cumulative volume (Area Chart), 3-variable relationships (Bubble Chart), conversion bottlenecks (Funnel), spatial density (Choropleth), network topology (Node-Link Graph), KPI target tracking (Bullet Graph), and deep hierarchies (Sunburst).",
      ],
    },
  ];

  // ------------------------------------------------------------------------
  // DOM References
  // ------------------------------------------------------------------------
  const telemetryBody = document.getElementById("telemetry-body");
  const telemetryGain = document.getElementById("telemetry-gain");
  const telemetrySparkline = document.getElementById("telemetry-sparkline");
  const telemetryTabs = document.querySelectorAll(".telemetry-tab");

  const projectsGrid = document.getElementById("projects-grid");
  const filterBtns = document.querySelectorAll(".filter-btn");
  const writingGrid = document.getElementById("writing-grid");

  const modalBackdrop = document.getElementById("modal-backdrop");
  const modalBadge = document.getElementById("modal-badge");
  const modalTitle = document.getElementById("modal-title");
  const modalBody = document.getElementById("modal-body");
  const modalClose = document.getElementById("modal-close");

  const toastEl = document.getElementById("toast");
  const navbar = document.getElementById("navbar");
  const menuToggle = document.getElementById("menu-toggle");
  const mobileDrawer = document.getElementById("mobile-drawer");

  let lastFocusedEl = null;
  let toastTimer = null;

  // ------------------------------------------------------------------------
  // Toast & Clipboard
  // ------------------------------------------------------------------------
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2600);
  }

  async function copyEmail() {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(EMAIL);
      } else {
        const tmp = document.createElement("textarea");
        tmp.value = EMAIL;
        tmp.style.position = "fixed";
        tmp.style.opacity = "0";
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand("copy");
        tmp.remove();
      }
      showToast(`Copied ${EMAIL} to clipboard`);
    } catch {
      showToast(`Email: ${EMAIL}`);
    }
  }

  ["copy-email-nav", "copy-email-hero", "copy-email-contact"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("click", copyEmail);
  });

  // ------------------------------------------------------------------------
  // Hero Telemetry Widget & SVG Sparkline
  // ------------------------------------------------------------------------
  function buildPoints(values, width, height, padX, padY) {
    const min = 50;
    const max = 100;
    const stepX = (width - padX * 2) / (values.length - 1);
    return values.map((v, i) => {
      const x = padX + i * stepX;
      const y = height - padY - ((v - min) / (max - min)) * (height - padY * 2);
      return [Number(x.toFixed(1)), Number(y.toFixed(1))];
    });
  }

  function renderSparkline(baseline, current) {
    if (!telemetrySparkline) return;
    const w = 360;
    const h = 88;
    const basePts = buildPoints(baseline, w, h, 8, 10);
    const currPts = buildPoints(current, w, h, 8, 10);

    const toLine = (pts) => pts.map((p) => `${p[0]},${p[1]}`).join(" ");
    const areaPath =
      `M ${currPts[0][0]},${h - 8} ` +
      currPts.map((p) => `L ${p[0]},${p[1]}`).join(" ") +
      ` L ${currPts[currPts.length - 1][0]},${h - 8} Z`;

    const last = currPts[currPts.length - 1];

    telemetrySparkline.innerHTML = `
      <defs>
        <linearGradient id="sparkArea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.35" />
          <stop offset="100%" stop-color="#38bdf8" stop-opacity="0" />
        </linearGradient>
      </defs>
      <path d="${areaPath}" fill="url(#sparkArea)" />
      <polyline
        fill="none"
        stroke="rgba(148,163,184,0.42)"
        stroke-width="1.6"
        stroke-dasharray="4 4"
        points="${toLine(basePts)}"
      />
      <polyline
        fill="none"
        stroke="#38bdf8"
        stroke-width="2.4"
        stroke-linecap="round"
        stroke-linejoin="round"
        points="${toLine(currPts)}"
      />
      <circle cx="${last[0]}" cy="${last[1]}" r="4.2" fill="#34d399" stroke="#07090e" stroke-width="1.8" />
    `;
  }

  function renderPipeline(key) {
    const data = PIPELINES[key];
    if (!data || !telemetryBody) return;

    telemetryBody.innerHTML = `
      <div class="telemetry-kv">
        ${data.stats
          .map(
            (s) => `
          <div class="telemetry-stat">
            <span class="telemetry-stat__k">${s.k}</span>
            <span class="telemetry-stat__v">${s.v}</span>
          </div>`
          )
          .join("")}
      </div>
      <div class="telemetry-pipeline-line">${data.flow}</div>
    `;

    if (telemetryGain) telemetryGain.textContent = data.gain;
    renderSparkline(data.baseline, data.current);
  }

  telemetryTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      telemetryTabs.forEach((t) => {
        t.classList.remove("is-active");
        t.setAttribute("aria-selected", "false");
      });
      tab.classList.add("is-active");
      tab.setAttribute("aria-selected", "true");
      renderPipeline(tab.dataset.pipeline);
    });
  });

  renderPipeline("mpg");

  // ------------------------------------------------------------------------
  // Projects Rendering & Filtering
  // ------------------------------------------------------------------------
  function getPptFilePath(reportFile) {
    return `slides/${reportFile.replace(/\.(pdf|docx)$/i, ".pptx")}`;
  }

  function getPptFileName(reportFile) {
    return reportFile.replace(/\.(pdf|docx)$/i, ".pptx");
  }

  function buildProjectSlides(proj) {
    const steps = proj.caseStudy.architecture
      .split("->")
      .map((s) => s.trim())
      .filter(Boolean);

    const slides = [
      {
        label: "Cover",
        eyebrow: `${proj.categoryLabel.toUpperCase()} · ${proj.badge}`,
        title: proj.title,
        html: `
          <p class="ppt-cover-summary">${proj.summary}</p>
          <div class="ppt-kpi-row">
            ${proj.metrics
              .map(
                (m) => `
              <div class="ppt-kpi-card">
                <strong>${m.val}</strong>
                <span>${m.lbl}</span>
              </div>`
              )
              .join("")}
          </div>
          <div class="tag-cloud">${proj.tags.map((t) => `<span class="tag">${t}</span>`).join("")}</div>
        `,
      },
      {
        label: "Problem & Flow",
        eyebrow: `${proj.categoryLabel.toUpperCase()} // PROBLEM & PIPELINE`,
        title: "Problem Statement & System Architecture",
        html: `
          <div class="ppt-panel ppt-panel--coral">
            <span class="ppt-panel__label mono">01 // PROBLEM STATEMENT</span>
            <p>${proj.caseStudy.problem}</p>
          </div>
          <div class="ppt-panel">
            <span class="ppt-panel__label mono">02 // END-TO-END PIPELINE ARCHITECTURE</span>
            <div class="ppt-pipeline-grid">
              ${steps
                .map(
                  (st, i) => `
                <div class="ppt-pipeline-step">
                  <span class="mono">STAGE 0${i + 1}</span>
                  <p>${st}</p>
                </div>`
                )
                .join("")}
            </div>
          </div>
        `,
      },
      {
        label: "Visual Analytics",
        eyebrow: `${proj.categoryLabel.toUpperCase()} // DATA VISUALIZATION`,
        title: proj.viz ? proj.viz.title : "Quantitative Visualization",
        html: `<div class="ppt-stage__viz">${renderProjectViz(proj.viz)}</div>`,
      },
      {
        label: "Methodology",
        eyebrow: `${proj.categoryLabel.toUpperCase()} // EXECUTION`,
        title: "Methodology & Key Engineering Decisions",
        html: `
          <div class="ppt-list-cards">
            ${proj.caseStudy.approach
              .map(
                (item, i) => `
              <div class="ppt-list-card">
                <span class="ppt-list-badge mono">0${i + 1}</span>
                <span>${item}</span>
              </div>`
              )
              .join("")}
          </div>
        `,
      },
    ];

    if (proj.caseStudy.contributions) {
      slides.push({
        label: "My Additions",
        eyebrow: "THESIS REVIEW SCOPE // MY ROLE",
        title: "What I Did & Added Beyond the Original Thesis",
        html: `
          <div class="ppt-list-cards">
            ${proj.caseStudy.contributions
              .map(
                (item, i) => `
              <div class="ppt-list-card">
                <span class="ppt-list-badge ppt-list-badge--emerald mono">+${i + 1}</span>
                <span>${item}</span>
              </div>`
              )
              .join("")}
          </div>
        `,
      });
    }

    slides.push({
      label: "Impact",
      eyebrow: `${proj.categoryLabel.toUpperCase()} // OUTCOMES`,
      title: "Results, Quantified Impact & Takeaways",
      html: `
        <div class="ppt-panel ppt-panel--emerald">
          <span class="ppt-panel__label mono">QUANTIFIED RESULTS &amp; IMPACT</span>
          <p>${proj.caseStudy.impact}</p>
        </div>
        <div class="ppt-kpi-row">
          ${proj.metrics
            .map(
              (m) => `
            <div class="ppt-kpi-card">
              <strong>${m.val}</strong>
              <span>${m.lbl}</span>
            </div>`
            )
            .join("")}
        </div>
      `,
    });

    return slides;
  }

  function buildArticleSlides(art) {
    return [
      {
        label: "Cover",
        eyebrow: `${art.tag.toUpperCase()} · ${art.date} · ${art.readTime}`,
        title: art.title,
        html: `
          <p class="ppt-cover-summary">${art.excerpt}</p>
          <div class="ppt-panel">
            <span class="ppt-panel__label mono">PRESENTATION SOURCE</span>
            <p class="mono">${art.pptFile}</p>
          </div>
        `,
      },
      {
        label: "Scope",
        eyebrow: `${art.tag.toUpperCase()} // OVERVIEW`,
        title: "Scope & Core Methodology",
        html: `
          <div class="ppt-list-cards">
            ${art.body
              .slice(0, 2)
              .map(
                (para, i) => `
              <div class="ppt-list-card">
                <span class="ppt-list-badge mono">0${i + 1}</span>
                <span>${para}</span>
              </div>`
              )
              .join("")}
          </div>
        `,
      },
      {
        label: "Findings",
        eyebrow: `${art.tag.toUpperCase()} // FINDINGS`,
        title: "Key Insights & Takeaways",
        html: `
          <div class="ppt-panel ppt-panel--emerald">
            <span class="ppt-panel__label mono">KEY INSIGHTS</span>
            <p>${art.body[2] || art.body[art.body.length - 1]}</p>
          </div>
          <div class="ppt-panel">
            <span class="ppt-panel__label mono">EXECUTIVE SUMMARY</span>
            <p>${art.excerpt}</p>
          </div>
        `,
      },
    ];
  }

  // ------------------------------------------------------------------------
  // Zero-Code Auto-Import Engine (Browser Dropzone + custom_projects.js)
  // ------------------------------------------------------------------------
  const CUSTOM_PROJECTS_KEY = "rahma_portfolio_custom_projects";
  const projectDropzone = document.getElementById("project-dropzone");
  const projectImportInput = document.getElementById("project-import-input");
  const importStatusEl = document.getElementById("import-status");
  const clearImportedBtn = document.getElementById("clear-imported-btn");
  let activeFilter = "all";

  function loadBrowserProjects() {
    try {
      const raw = localStorage.getItem(CUSTOM_PROJECTS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  let browserProjects = loadBrowserProjects();

  function saveBrowserProjects() {
    try {
      localStorage.setItem(CUSTOM_PROJECTS_KEY, JSON.stringify(browserProjects));
    } catch (_) {
      showToast("Storage full — remove older browser imports to save more.");
    }
  }

  function getFolderProjects() {
    return Array.isArray(window.IMPORTED_PROJECTS) ? window.IMPORTED_PROJECTS : [];
  }

  function getAllProjects() {
    return [...browserProjects, ...getFolderProjects(), ...PROJECTS];
  }

  function updateClearBtn() {
    if (clearImportedBtn) {
      clearImportedBtn.hidden = browserProjects.length === 0;
    }
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function cleanTitleFromFilename(filename) {
    const stem = filename.replace(/\.[^.]+$/, "");
    const noise = new Set(["fix", "fixx", "fixxx", "final", "revisi", "rev", "draft", "new", "copy"]);
    const acronyms = new Set(["ml", "ai", "cnn", "eda", "sql", "mysql", "api", "db", "osn", "ols", "kpi", "csv", "pdf", "ppt", "pptx", "erd", "r", "c", "pos", "crm", "gui", "nlp", "iot"]);
    const words = stem
      .replace(/[_\-.]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .split(" ")
      .filter((w) => w && !noise.has(w.toLowerCase()));
    if (!words.length) return "Uploaded Project";
    return words
      .map((w) => {
        const low = w.toLowerCase();
        if (acronyms.has(low)) return w.toUpperCase();
        return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
      })
      .join(" ");
  }

  async function extractZipEntryTexts(arrayBuffer, entryMatcher) {
    const bytes = new Uint8Array(arrayBuffer);
    const view = new DataView(arrayBuffer);
    let eocd = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65558); i--) {
      if (view.getUint32(i, true) === 0x06054b50) {
        eocd = i;
        break;
      }
    }
    if (eocd === -1) return "";
    const cdOffset = view.getUint32(eocd + 16, true);
    const totalEntries = view.getUint16(eocd + 10, true);
    const decoder = new TextDecoder("utf-8", { fatal: false });
    const chunks = [];
    let pos = cdOffset;

    for (let i = 0; i < totalEntries && pos + 46 <= bytes.length; i++) {
      if (view.getUint32(pos, true) !== 0x02014b50) break;
      const method = view.getUint16(pos + 10, true);
      const compSize = view.getUint32(pos + 20, true);
      const nameLen = view.getUint16(pos + 28, true);
      const extraLen = view.getUint16(pos + 30, true);
      const commentLen = view.getUint16(pos + 32, true);
      const localOffset = view.getUint32(pos + 42, true);
      const name = decoder.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));
      pos += 46 + nameLen + extraLen + commentLen;

      if (!entryMatcher(name)) continue;
      if (localOffset + 30 > bytes.length || view.getUint32(localOffset, true) !== 0x04034b50) continue;
      const lNameLen = view.getUint16(localOffset + 26, true);
      const lExtraLen = view.getUint16(localOffset + 28, true);
      const dataStart = localOffset + 30 + lNameLen + lExtraLen;
      const compData = bytes.subarray(dataStart, dataStart + compSize);

      try {
        let outBytes = null;
        if (method === 0) {
          outBytes = compData;
        } else if (method === 8 && typeof DecompressionStream !== "undefined") {
          const ds = new DecompressionStream("deflate-raw");
          const writer = ds.writable.getWriter();
          writer.write(compData);
          writer.close();
          const buf = await new Response(ds.readable).arrayBuffer();
          outBytes = new Uint8Array(buf);
        }
        if (outBytes) {
          const xml = decoder.decode(outBytes);
          const clean = xml
            .replace(/<\/(w:p|a:p|p:sp|tr|div|br)>/gi, "\n")
            .replace(/<[^>]+>/g, " ")
            .replace(/&amp;/g, "&")
            .replace(/&lt;/g, "<")
            .replace(/&gt;/g, ">")
            .replace(/&quot;/g, '"')
            .replace(/[ \t]+/g, " ")
            .trim();
          if (clean) chunks.push(clean);
        }
      } catch (_) {
        // Skip unreadable ZIP entry
      }
    }
    return chunks.join("\n");
  }

  function extractPdfTextHeuristic(arrayBuffer) {
    const decoder = new TextDecoder("latin1");
    const raw = decoder.decode(new Uint8Array(arrayBuffer).subarray(0, Math.min(arrayBuffer.byteLength, 2 * 1024 * 1024)));
    const matches = [];
    const re = /\(([^()\\]{4,180})\)\s*Tj/g;
    let m;
    while ((m = re.exec(raw)) !== null && matches.length < 180) {
      const cleaned = m[1].replace(/[^\x20-\x7E]/g, " ").replace(/\s+/g, " ").trim();
      if (cleaned.length >= 4 && /[A-Za-z]/.test(cleaned)) matches.push(cleaned);
    }
    return matches.join(" ");
  }

  function classifyDomain(text, filename) {
    const hay = `${filename} ${text}`.toLowerCase();
    const defs = [
      {
        category: "ml",
        categoryLabel: "ML & Modeling",
        badge: "ML · AUTO",
        words: ["regression", "random forest", "xgboost", "classification", "accuracy", "r2", "r²", "rmse", "mae", "mape", "model", "machine learning", "deep learning", "cnn", "neural", "feature", "training", "scikit", "sklearn", "ols", "prediction"],
      },
      {
        category: "db",
        categoryLabel: "Databases & Viz",
        badge: "DB & VIZ · AUTO",
        words: ["sql", "mysql", "database", "basis data", "erd", "schema", "tabel", "table", "query", "join", "dashboard", "visualisasi", "visualization", "chart", "power bi", "tableau", "normalisasi", "foreign key"],
      },
      {
        category: "algo",
        categoryLabel: "Algorithms & Systems",
        badge: "ALGO · AUTO",
        words: ["dijkstra", "graph", "tree", "linked list", "recursion", "algorithm", "algoritma", "stack", "queue", "pointer", "complexity", "c99", "struct", "tkinter", "gui", "prototype", "routing"],
      },
      {
        category: "eda",
        categoryLabel: "EDA & Civic",
        badge: "EDA · AUTO",
        words: ["eda", "exploratory", "time series", "anomaly", "outlier", "survey", "sosialisasi", "education", "pendidikan", "inequality", "bps", "dapodik", "statistik", "anova", "correlation", "trend", "report", "laporan"],
      },
    ];
    let best = defs[3];
    let bestScore = -1;
    defs.forEach((d) => {
      const score = d.words.reduce((acc, w) => acc + (hay.includes(w) ? 1 : 0), 0);
      if (score > bestScore) {
        bestScore = score;
        best = d;
      }
    });
    return best;
  }

  function detectTags(text, ext) {
    const hay = text.toLowerCase();
    const candidates = [
      ["Python", ["python", "pandas", "numpy", "ipynb", "py"]],
      ["R", ["ggplot", "rstudio", "dbinom", "tukey", "shapiro"]],
      ["Scikit-learn", ["sklearn", "scikit", "gridsearch", "random forest"]],
      ["Statsmodels", ["statsmodels", "ols", "breusch", "durbin"]],
      ["MySQL / SQL", ["mysql", "sql", "select ", "create table", "join"]],
      ["ERD Modeling", ["erd", "entity relationship", "primary key", "foreign key"]],
      ["CNN / Deep Learning", ["cnn", "mobilenet", "deep learning", "tensorflow", "pytorch"]],
      ["Time Series", ["time series", "seasonality", "acf", "decompose", "mad"]],
      ["Data Viz", ["visualization", "visualisasi", "dashboard", "chart", "matplotlib", "seaborn"]],
      ["Graph / Tree", ["dijkstra", "graph", "n-ary", "linked list", "recursion"]],
      ["C Language", ["stdio.h", "stdlib.h", "scanf", "printf"]],
      ["CSV Analytics", [ext === "csv" ? ext : "___never___"]],
    ];
    const tags = candidates.filter(([, keys]) => keys.some((k) => hay.includes(k))).map(([name]) => name);
    tags.unshift(ext.toUpperCase());
    return [...new Set(tags)].slice(0, 5);
  }

  function parseCsvSummary(text) {
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) return null;
    const delim = lines[0].includes(";") && !lines[0].includes(",") ? ";" : ",";
    const headers = lines[0].split(delim).map((h) => h.trim().replace(/^"|"$/g, ""));
    const rows = lines.slice(1).map((l) => l.split(delim).map((c) => c.trim().replace(/^"|"$/g, "")));

    let numCol = -1;
    let labelCol = 0;
    for (let c = 0; c < headers.length; c++) {
      const nums = rows.slice(0, 40).map((r) => Number(r[c])).filter((n) => Number.isFinite(n));
      if (nums.length >= Math.min(3, rows.length)) {
        numCol = c;
        labelCol = c === 0 && headers.length > 1 ? 1 : 0;
        break;
      }
    }

    let viz = null;
    if (numCol >= 0) {
      const items = rows
        .slice(0, 5)
        .map((r, i) => {
          const val = Number(r[numCol]);
          if (!Number.isFinite(val)) return null;
          return {
            label: (r[labelCol] || `Row ${i + 1}`).slice(0, 14),
            val: Number(val.toFixed(2)),
            display: String(Number(val.toFixed(2))),
          };
        })
        .filter(Boolean);
      if (items.length >= 2) {
        const maxVal = Math.max(...items.map((x) => Math.abs(x.val)), 1) * 1.15;
        viz = {
          type: "bars",
          title: `Auto Chart: ${headers[numCol].slice(0, 26)}`,
          highlight: `${rows.length} Rows · ${headers.length} Cols`,
          maxVal,
          items,
        };
      }
    }
    return {
      rowCount: rows.length,
      colCount: headers.length,
      headers,
      viz,
    };
  }

  function extractKeyMetrics(text, file, csvInfo) {
    const metrics = [];
    if (csvInfo) {
      metrics.push({ val: `${csvInfo.rowCount} Rows`, lbl: "CSV Records Parsed" });
      metrics.push({ val: `${csvInfo.colCount} Cols`, lbl: "Dataset Columns" });
      return metrics;
    }
    const patterns = [
      [/r(?:\^2|²|2)\s*[:=]?\s*(0\.\d{2,4})/i, (m) => ({ val: m[1], lbl: "Detected R² Score" })],
      [/accuracy\s*[:=]?\s*(\d{1,3}(?:\.\d{1,2})?\s*%)/i, (m) => ({ val: m[1].replace(/\s+/, ""), lbl: "Detected Accuracy" })],
      [/mape\s*[:=]?\s*(\d{1,3}(?:\.\d{1,2})?\s*%)/i, (m) => ({ val: m[1].replace(/\s+/, ""), lbl: "Detected MAPE" })],
      [/rmse\s*[:=]?\s*(\d+(?:\.\d{1,3})?)/i, (m) => ({ val: m[1], lbl: "Detected RMSE" })],
      [/mae\s*[:=]?\s*(\d+(?:\.\d{1,3})?)/i, (m) => ({ val: m[1], lbl: "Detected MAE" })],
      [/(\d+(?:,\d{3})*)\s+(rows|records|students|samples|observations|tables|slides|classes)/i, (m) => ({ val: `${m[1]}`, lbl: `Detected ${m[2]}` })],
    ];
    for (const [re, fmt] of patterns) {
      const m = text.match(re);
      if (m) metrics.push(fmt(m));
      if (metrics.length >= 2) break;
    }
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    if (metrics.length < 2 && words > 20) {
      metrics.push({ val: `${words}`, lbl: "Words Auto-Parsed" });
    }
    if (metrics.length < 2) {
      const kb = Math.max(1, Math.round(file.size / 1024));
      metrics.push({ val: `${kb} KB`, lbl: "Source File Size" });
    }
    return metrics.slice(0, 2);
  }

  function extractSentences(text, maxCount = 5) {
    return text
      .replace(/\s+/g, " ")
      .split(/(?<=[.!?])\s+|\n+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 30 && s.length <= 240)
      .slice(0, maxCount);
  }

  async function processUploadedProjectFile(file) {
    const ext = (file.name.split(".").pop() || "file").toLowerCase();
    const buf = await file.arrayBuffer();
    let extractedText = "";
    let csvInfo = null;

    if (["txt", "md", "py", "json", "csv", "ipynb"].includes(ext)) {
      const rawText = new TextDecoder("utf-8", { fatal: false }).decode(buf);
      if (ext === "csv") {
        csvInfo = parseCsvSummary(rawText);
        extractedText = `CSV dataset with columns: ${csvInfo ? csvInfo.headers.join(", ") : "unknown"}. ${rawText.slice(0, 1200)}`;
      } else if (ext === "ipynb") {
        try {
          const nb = JSON.parse(rawText);
          const cells = Array.isArray(nb.cells) ? nb.cells : [];
          extractedText = cells
            .map((c) => (Array.isArray(c.source) ? c.source.join("") : String(c.source || "")))
            .join("\n");
        } catch (_) {
          extractedText = rawText;
        }
      } else {
        extractedText = rawText;
      }
    } else if (ext === "docx") {
      extractedText = await extractZipEntryTexts(buf, (n) => n === "word/document.xml");
    } else if (ext === "pptx") {
      extractedText = await extractZipEntryTexts(buf, (n) => /^ppt\/slides\/slide\d+\.xml$/i.test(n));
    } else if (ext === "pdf") {
      extractedText = extractPdfTextHeuristic(buf);
    }

    const title = cleanTitleFromFilename(file.name);
    const domain = classifyDomain(extractedText, file.name);
    const tags = detectTags(extractedText, ext);
    const metrics = extractKeyMetrics(extractedText, file, csvInfo);
    const sentences = extractSentences(extractedText, 6);

    const summary =
      sentences[0] ||
      `Automatically imported ${ext.toUpperCase()} project file (${file.name}). Title, category, tags, metrics, and interactive slide deck were generated directly without manual input.`;

    const approach =
      sentences.length >= 2
        ? sentences.slice(1, 4)
        : [
            `Auto-ingested ${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB) directly in browser without code changes.`,
            `Classified under ${domain.categoryLabel} using automated keyword scoring (${tags.join(", ")}).`,
            "Generated structured Case Study sections, visual summary, and interactive PPT Slide Deck automatically.",
          ];

    const viz =
      (csvInfo && csvInfo.viz) || {
        type: "flow",
        title: `Auto-Processed ${ext.toUpperCase()} Pipeline`,
        highlight: `${domain.categoryLabel}`,
        nodes: [
          { title: `${ext.toUpperCase()} File`, sub: `${Math.max(1, Math.round(file.size / 1024))} KB`, accent: "#38bdf8" },
          { title: "Auto Parse", sub: `${tags[1] || "Content"}`, accent: "#818cf8" },
          { title: "Metrics", sub: metrics[0].val, accent: "#fbbf24" },
          { title: "PPT Deck", sub: "5 Slides", accent: "#34d399" },
        ],
        footer: `Auto-generated from ${file.name} · Zero code / zero manual notes`,
      };

    return {
      id: `auto-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      category: domain.category,
      categoryLabel: domain.categoryLabel,
      badge: domain.badge,
      title: escapeHtml(title),
      summary: escapeHtml(summary),
      metrics: metrics.map((m) => ({ val: escapeHtml(m.val), lbl: escapeHtml(m.lbl) })),
      tags: tags.map((t) => escapeHtml(t)),
      reportFile: file.name,
      isBrowserImported: true,
      viz,
      caseStudy: {
        problem: escapeHtml(
          sentences[0] ||
            `Imported project report '${file.name}' requiring structured summary, visualization, and presentation-ready slides.`
        ),
        architecture: `${file.name} -> Client-Side Parser -> Keyword Classifier (${domain.categoryLabel}) -> SVG Viz -> Interactive PPT Slides`,
        approach: approach.map((s) => escapeHtml(s)),
        impact: escapeHtml(
          sentences[sentences.length - 1] ||
            `Successfully converted '${file.name}' into a live portfolio card and presentation deck automatically.`
        ),
      },
    };
  }

  async function handleIncomingProjectFiles(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    if (importStatusEl) importStatusEl.textContent = `Auto-processing ${files.length} file(s)...`;

    let added = 0;
    for (const file of files) {
      try {
        const proj = await processUploadedProjectFile(file);
        browserProjects.unshift(proj);
        added += 1;
      } catch (_) {
        showToast(`Could not process ${file.name}`);
      }
    }

    if (added > 0) {
      saveBrowserProjects();
      updateClearBtn();
      renderProjects(activeFilter);
      if (importStatusEl) {
        importStatusEl.textContent = `Added ${added} project(s) automatically — card, chart & PPT slides are live!`;
      }
      showToast(`Auto-added ${added} project(s) with slides!`);
    }
  }

  if (projectImportInput) {
    projectImportInput.addEventListener("change", (e) => {
      handleIncomingProjectFiles(e.target.files);
      projectImportInput.value = "";
    });
  }

  if (projectDropzone) {
    ["dragenter", "dragover"].forEach((ev) => {
      projectDropzone.addEventListener(ev, (e) => {
        e.preventDefault();
        projectDropzone.classList.add("is-dragover");
      });
    });
    ["dragleave", "drop"].forEach((ev) => {
      projectDropzone.addEventListener(ev, (e) => {
        e.preventDefault();
        projectDropzone.classList.remove("is-dragover");
      });
    });
    projectDropzone.addEventListener("drop", (e) => {
      handleIncomingProjectFiles(e.dataTransfer && e.dataTransfer.files);
    });
  }

  if (clearImportedBtn) {
    clearImportedBtn.addEventListener("click", () => {
      browserProjects = [];
      saveBrowserProjects();
      updateClearBtn();
      renderProjects(activeFilter);
      if (importStatusEl) importStatusEl.textContent = "Cleared browser-added projects.";
      showToast("Browser-added projects cleared.");
    });
  }

  function renderProjects(filter = "all") {
    if (!projectsGrid) return;
    activeFilter = filter;
    const allProjects = getAllProjects();
    const filtered =
      filter === "all" ? allProjects : allProjects.filter((p) => p.category === filter);

    projectsGrid.innerHTML = filtered
      .map(
        (p) => `
      <article class="glass-card project-card">
        <div class="project-card__top">
          <span class="project-card__category">${p.categoryLabel}</span>
          <span class="badge">${p.badge}</span>
        </div>
        <h3 class="project-card__title">${p.title}</h3>
        <p class="project-card__summary">${p.summary}</p>
        ${renderProjectViz(p.viz)}
        <div class="project-metrics">
          ${p.metrics
            .map(
              (m) => `
            <div class="project-metric">
              <span class="project-metric__val">${m.val}</span>
              <span class="project-metric__lbl">${m.lbl}</span>
            </div>`
            )
            .join("")}
        </div>
        <div class="tag-cloud">
          ${p.tags.map((t) => `<span class="tag">${t}</span>`).join("")}
        </div>
        <div class="project-card__footer">
          <div class="project-card__actions">
            <button class="link-inline" type="button" data-ppt-project-id="${p.id}">
              <span>View PPT Slides</span>
              <span aria-hidden="true">&rarr;</span>
            </button>
            <button class="link-muted" type="button" data-project-id="${p.id}" style="background:none;border:none;padding:0;cursor:pointer;font-size:0.82rem;">
              Case Study
            </button>
            ${
              p.isBrowserImported
                ? `<button class="remove-imported-btn" type="button" data-remove-project-id="${p.id}">Remove</button>`
                : ""
            }
          </div>
          ${
            p.isBrowserImported
              ? `<span class="link-muted mono">${escapeHtml(p.reportFile)}</span>`
              : `<a class="ppt-file-link mono" href="${p.pptFile || getPptFilePath(p.reportFile)}" download="${getPptFileName(p.reportFile)}">${getPptFileName(p.reportFile)}</a>`
          }
        </div>
      </article>`
      )
      .join("");
  }

  updateClearBtn();

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterBtns.forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      renderProjects(btn.dataset.filter);
    });
  });

  renderProjects("all");

  // ------------------------------------------------------------------------
  // Writing / Technical Reports Cards
  // ------------------------------------------------------------------------
  function renderWriting() {
    if (!writingGrid) return;
    writingGrid.innerHTML = ARTICLES.map(
      (a) => `
      <article class="glass-card writing-card reveal is-visible">
        <div class="writing-card__meta">
          <span>${a.tag}</span>
          <span>${a.date} &middot; ${a.readTime}</span>
        </div>
        <h3>${a.title}</h3>
        <p>${a.excerpt}</p>
        <div class="writing-card__cta" style="display:flex;flex-wrap:wrap;gap:0.9rem;align-items:center;justify-content:space-between;">
          <button class="link-inline" type="button" data-ppt-article-id="${a.id}">
            <span>View PPT Slides</span>
            <span aria-hidden="true">&rarr;</span>
          </button>
          <a class="ppt-file-link mono" href="${a.pptFile}" download>${a.pptFile.replace("slides/", "")}</a>
        </div>
      </article>`
    ).join("");
  }

  renderWriting();

  // ------------------------------------------------------------------------
  // Accessible Modal (Interactive PPT Slide Deck + Case Study Switcher)
  // ------------------------------------------------------------------------
  let activeDeckState = null;

  function openModal({ badge, title, html, isPpt = false }) {
    if (!modalBackdrop) return;
    lastFocusedEl = document.activeElement;
    const dialog = modalBackdrop.querySelector(".modal");
    if (dialog) dialog.classList.toggle("modal--ppt", Boolean(isPpt));
    modalBadge.textContent = badge;
    modalTitle.textContent = title;
    modalBody.innerHTML = html;
    modalBackdrop.hidden = false;
    document.body.style.overflow = "hidden";
    modalClose.focus();
  }

  function closeModal() {
    if (!modalBackdrop || modalBackdrop.hidden) return;
    activeDeckState = null;
    modalBackdrop.hidden = true;
    document.body.style.overflow = "";
    if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
      lastFocusedEl.focus();
    }
  }

  function renderDeckModal(state) {
    activeDeckState = state;
    const { badge, title, slides, slideIndex, mode, caseStudyHtml, pptPath, pptFileName } = state;
    const total = slides.length;
    const cur = slides[slideIndex] || slides[0];

    const modeBar = `
      <div class="modal-mode-bar">
        <div class="modal-mode-tabs" role="tablist" aria-label="View mode">
          <button class="modal-mode-tab ${mode === "ppt" ? "is-active" : ""}" type="button" data-modal-mode="ppt">
            PPT Slides (${total})
          </button>
          <button class="modal-mode-tab ${mode === "case" ? "is-active" : ""}" type="button" data-modal-mode="case">
            ${state.caseLabel || "Case Study"}
          </button>
        </div>
        ${
          state.hideDownload
            ? `<span class="mono" style="font-size:0.72rem;color:var(--text-muted)">Browser auto-deck (use Add_Project_Here.bat for .pptx file)</span>`
            : `<a class="ppt-download-btn mono" href="${pptPath}" download="${pptFileName}">Download .pptx</a>`
        }
      </div>
    `;

    let contentHtml = "";
    if (mode === "ppt") {
      contentHtml = `
        <div class="ppt-deck">
          <div class="ppt-stage">
            <div class="ppt-stage__head mono">
              <span class="ppt-stage__eyebrow">${cur.eyebrow}</span>
              <span class="ppt-stage__counter">SLIDE ${String(slideIndex + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}</span>
            </div>
            <h4 class="ppt-stage__title">${cur.title}</h4>
            <div class="ppt-stage__body">${cur.html}</div>
            <div class="ppt-stage__foot mono">
              <span>Rahma Aulia Azzahra Laeho &middot; S1 Sains Data UTY</span>
              <span>${pptFileName}</span>
            </div>
          </div>
          <div class="ppt-controls">
            <button class="ppt-nav-btn" type="button" data-ppt-nav="prev" ${slideIndex === 0 ? "disabled" : ""}>
              &larr; Prev Slide
            </button>
            <div class="ppt-dots">
              ${slides
                .map(
                  (s, idx) => `
                <button class="ppt-dot mono ${idx === slideIndex ? "is-active" : ""}" type="button" data-ppt-goto="${idx}">
                  ${idx + 1}. ${s.label}
                </button>`
                )
                .join("")}
            </div>
            <button class="ppt-nav-btn" type="button" data-ppt-nav="next" ${slideIndex === total - 1 ? "disabled" : ""}>
              Next Slide &rarr;
            </button>
          </div>
        </div>
      `;
    } else {
      contentHtml = caseStudyHtml;
    }

    openModal({
      badge,
      title,
      isPpt: mode === "ppt",
      html: `${modeBar}${contentHtml}`,
    });
  }

  function buildCaseStudyHtml(proj) {
    const pptPath = getPptFilePath(proj.reportFile);
    const pptName = getPptFileName(proj.reportFile);
    return `
      <div class="modal-viz">${renderProjectViz(proj.viz)}</div>
      <h4>Problem</h4>
      <p>${proj.caseStudy.problem}</p>
      <h4>Pipeline &amp; Architecture</h4>
      <div class="modal-arch">${proj.caseStudy.architecture}</div>
      <h4>Methodology &amp; Key Decisions</h4>
      <ul>${proj.caseStudy.approach.map((item) => `<li>${item}</li>`).join("")}</ul>
      ${
        proj.caseStudy.contributions
          ? `<h4>What I Did &amp; Added</h4>
             <ul>${proj.caseStudy.contributions.map((item) => `<li>${item}</li>`).join("")}</ul>`
          : ""
      }
      <h4>Results &amp; Impact</h4>
      <p>${proj.caseStudy.impact}</p>
      <p class="mono" style="font-size:0.78rem;color:var(--text-muted)">PPT Deck: <a class="ppt-file-link" href="${pptPath}" download="${pptName}">${pptName}</a></p>
    `;
  }

  document.addEventListener("click", (e) => {
    const modeBtn = e.target.closest("[data-modal-mode]");
    if (modeBtn && activeDeckState) {
      activeDeckState.mode = modeBtn.dataset.modalMode;
      renderDeckModal(activeDeckState);
      return;
    }

    const navBtn = e.target.closest("[data-ppt-nav]");
    if (navBtn && activeDeckState) {
      const dir = navBtn.dataset.pptNav === "next" ? 1 : -1;
      const nextIdx = Math.max(0, Math.min(activeDeckState.slides.length - 1, activeDeckState.slideIndex + dir));
      activeDeckState.slideIndex = nextIdx;
      renderDeckModal(activeDeckState);
      return;
    }

    const gotoBtn = e.target.closest("[data-ppt-goto]");
    if (gotoBtn && activeDeckState) {
      activeDeckState.slideIndex = Number(gotoBtn.dataset.pptGoto) || 0;
      renderDeckModal(activeDeckState);
      return;
    }

    const removeBtn = e.target.closest("[data-remove-project-id]");
    if (removeBtn) {
      browserProjects = browserProjects.filter((p) => p.id !== removeBtn.dataset.removeProjectId);
      saveBrowserProjects();
      updateClearBtn();
      renderProjects(activeFilter);
      showToast("Removed imported project.");
      return;
    }

    const pptProjBtn = e.target.closest("[data-ppt-project-id]");
    if (pptProjBtn) {
      const proj = getAllProjects().find((p) => p.id === pptProjBtn.dataset.pptProjectId);
      if (!proj) return;
      renderDeckModal({
        badge: `PPT DECK // ${proj.categoryLabel.toUpperCase()}`,
        title: proj.title,
        slides: buildProjectSlides(proj),
        slideIndex: 0,
        mode: "ppt",
        caseLabel: "Case Study",
        caseStudyHtml: buildCaseStudyHtml(proj),
        pptPath: proj.pptFile || getPptFilePath(proj.reportFile),
        pptFileName: getPptFileName(proj.reportFile),
        hideDownload: Boolean(proj.isBrowserImported),
      });
      return;
    }

    const projBtn = e.target.closest("[data-project-id]");
    if (projBtn) {
      const proj = getAllProjects().find((p) => p.id === projBtn.dataset.projectId);
      if (!proj) return;
      renderDeckModal({
        badge: `CASE STUDY // ${proj.categoryLabel.toUpperCase()}`,
        title: proj.title,
        slides: buildProjectSlides(proj),
        slideIndex: 0,
        mode: "case",
        caseLabel: "Case Study",
        caseStudyHtml: buildCaseStudyHtml(proj),
        pptPath: proj.pptFile || getPptFilePath(proj.reportFile),
        pptFileName: getPptFileName(proj.reportFile),
        hideDownload: Boolean(proj.isBrowserImported),
      });
      return;
    }

    const pptArtBtn = e.target.closest("[data-ppt-article-id], [data-article-id]");
    if (pptArtBtn) {
      const artId = pptArtBtn.dataset.pptArticleId || pptArtBtn.dataset.articleId;
      const art = ARTICLES.find((a) => a.id === artId);
      if (!art) return;
      renderDeckModal({
        badge: `${art.tag.toUpperCase()} // ${art.readTime.toUpperCase()}`,
        title: art.title,
        slides: buildArticleSlides(art),
        slideIndex: 0,
        mode: pptArtBtn.dataset.pptArticleId ? "ppt" : "case",
        caseLabel: "Full Summary",
        caseStudyHtml: art.body.map((p) => `<p>${p}</p>`).join(""),
        pptPath: art.pptFile,
        pptFileName: art.pptFile.replace("slides/", ""),
      });
    }
  });

  if (modalClose) modalClose.addEventListener("click", closeModal);
  if (modalBackdrop) {
    modalBackdrop.addEventListener("click", (e) => {
      if (e.target === modalBackdrop) closeModal();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeModal();
      return;
    }
    if (activeDeckState && activeDeckState.mode === "ppt" && modalBackdrop && !modalBackdrop.hidden) {
      if (e.key === "ArrowRight" && activeDeckState.slideIndex < activeDeckState.slides.length - 1) {
        activeDeckState.slideIndex += 1;
        renderDeckModal(activeDeckState);
      } else if (e.key === "ArrowLeft" && activeDeckState.slideIndex > 0) {
        activeDeckState.slideIndex -= 1;
        renderDeckModal(activeDeckState);
      }
    }
  });

  // ------------------------------------------------------------------------
  // Contact Form Validation
  // ------------------------------------------------------------------------
  const contactForm = document.getElementById("contact-form");
  const formStatus = document.getElementById("form-status");

  if (contactForm) {
    contactForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = contactForm.name.value.trim();
      const email = contactForm.email.value.trim();
      const message = contactForm.message.value.trim();

      if (!name || !email.includes("@") || message.length < 8) {
        formStatus.textContent = "Please fill out your name, a valid email, and a short message.";
        formStatus.classList.add("is-error");
        return;
      }

      formStatus.classList.remove("is-error");
      formStatus.textContent = `Thanks, ${name}! Your message has been validated (static demo — wire to Formspree or your backend).`;
      showToast("Message validated & ready to send");
      contactForm.reset();
    });
  }

  // ------------------------------------------------------------------------
  // Navbar Scroll Spy & Mobile Drawer
  // ------------------------------------------------------------------------
  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener("click", () => {
      const expanded = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", String(!expanded));
      mobileDrawer.hidden = expanded;
    });

    mobileDrawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        mobileDrawer.hidden = true;
        menuToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  window.addEventListener(
    "scroll",
    () => {
      if (navbar) {
        navbar.classList.toggle("is-scrolled", window.scrollY > 18);
      }
    },
    { passive: true }
  );

  // Scroll Reveal Observer
  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }

  // Active Section Highlighting
  const navLinks = document.querySelectorAll(".nav-links a");
  const sections = [...document.querySelectorAll("main section[id]")];
  if ("IntersectionObserver" in window && sections.length) {
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.getAttribute("id");
          navLinks.forEach((a) => {
            a.classList.toggle("is-active", a.getAttribute("href") === `#${id}`);
          });
        });
      },
      { rootMargin: "-40% 0px -50% 0px" }
    );
    sections.forEach((sec) => spy.observe(sec));
  }

  // Footer Year
  // ------------------------------------------------------------------------
  // Profile Photo Space (assets/profile.jpg + live browser upload preview)
  // ------------------------------------------------------------------------
  const photoFrame = document.getElementById("profile-photo-frame");
  const photoImg = document.getElementById("profile-photo-img");
  const photoPlaceholder = document.getElementById("profile-photo-placeholder");
  const photoInput = document.getElementById("profile-photo-input");
  const photoReset = document.getElementById("profile-photo-reset");
  const PHOTO_STORAGE_KEY = "rahma_portfolio_profile_photo";

  function showProfilePhoto(src, isCustom = false) {
    if (!photoImg || !photoPlaceholder || !photoFrame) return;
    photoImg.src = src;
    photoImg.hidden = false;
    photoPlaceholder.hidden = true;
    photoFrame.classList.add("has-photo");
    if (photoReset) photoReset.hidden = !isCustom;
  }

  function showPhotoPlaceholder() {
    if (!photoImg || !photoPlaceholder || !photoFrame) return;
    photoImg.hidden = true;
    photoPlaceholder.hidden = false;
    photoFrame.classList.remove("has-photo");
    if (photoReset) photoReset.hidden = true;
  }

  if (photoImg) {
    photoImg.addEventListener("load", () => {
      if (photoImg.naturalWidth > 0) {
        photoImg.hidden = false;
        if (photoPlaceholder) photoPlaceholder.hidden = true;
        if (photoFrame) photoFrame.classList.add("has-photo");
      }
    });

    photoImg.addEventListener("error", () => {
      showPhotoPlaceholder();
    });

    try {
      const savedPhoto = localStorage.getItem(PHOTO_STORAGE_KEY);
      if (savedPhoto) {
        showProfilePhoto(savedPhoto, true);
      }
    } catch (_) {
      // Ignore storage errors in restricted contexts
    }
  }

  if (photoInput) {
    photoInput.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || "");
        if (!result) return;
        showProfilePhoto(result, true);
        try {
          localStorage.setItem(PHOTO_STORAGE_KEY, result);
          showToast("Profile photo updated!");
        } catch (_) {
          showToast("Preview updated (file too large to save across reloads; place it in assets/profile.jpg)");
        }
      };
      reader.readAsDataURL(file);
    });
  }

  if (photoReset) {
    photoReset.addEventListener("click", () => {
      try {
        localStorage.removeItem(PHOTO_STORAGE_KEY);
      } catch (_) {
        // Ignore storage errors
      }
      if (photoInput) photoInput.value = "";
      if (photoImg) photoImg.src = "assets/profile.jpg";
      showToast("Custom photo cleared.");
    });
  }

  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // ------------------------------------------------------------------------
  // Subtle Latent-Space Neural Canvas
  // ------------------------------------------------------------------------
  const canvas = document.getElementById("neural-canvas");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (canvas && !reducedMotion) {
    const ctx = canvas.getContext("2d");
    let width = 0;
    let height = 0;
    let nodes = [];
    const mouse = { x: -9999, y: -9999 };

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.min(48, Math.max(20, Math.floor((width * height) / 36000)));
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        r: Math.random() * 1.4 + 1,
      }));
    }

    window.addEventListener("resize", resize);
    window.addEventListener(
      "mousemove",
      (e) => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
      },
      { passive: true }
    );

    function draw() {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        a.x += a.vx;
        a.y += a.vy;

        if (a.x < 0 || a.x > width) a.vx *= -1;
        if (a.y < 0 || a.y > height) a.vy *= -1;

        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(56, 189, 248, 0.45)";
        ctx.fill();

        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 145) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(129, 140, 248, ${(1 - dist / 145) * 0.18})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }

        const mDist = Math.hypot(a.x - mouse.x, a.y - mouse.y);
        if (mDist < 170) {
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.strokeStyle = `rgba(56, 189, 248, ${(1 - mDist / 170) * 0.28})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      requestAnimationFrame(draw);
    }

    resize();
    draw();
  }
})();
