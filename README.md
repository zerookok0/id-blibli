# Blibli 复刻站（印尼 blibli.com）

`https://www.blibli.com/` 的 1:1 storefront 复刻 + 全套结账链路。**纯静态站（Cloudflare Pages）+ Pages Functions**，
零运行时依赖、不需要 `npm install`。商品、价格、图片、评分、评论全部来自原站真实数据；**售价完全按原站标价**（有折扣如实显示原价划线 + `-N%`）。

---

## 1. 交付形态

| 页面 | 路由 | 说明 |
|---|---|---|
| 首页 | `/` | 按源站首页版式 1:1 排布：顶部蓝条 + 白色 header（官方 Logo / 圆角搜索框 / 购物车 / 通知 / Masuk·Daftar）+ 二级导航与 **Kategori 巨型菜单**（15 个一级类目 × 60 个子类目）→ **主轮播**（自动播放/箭头/圆点/触摸滑动）→ **Trust 四宫格**（Pasti ori / Retur / Tepat waktu / Perlindungan）→ **快捷入口**（原站图标）→ **三连促销 banner** → **Member baru? Ini promo mu!**（领券码 + Salin + 横滑商品卡）→ **Flash sale**（蓝色标题条 + 倒计时 + 进度条 + 横滑）→ **Lagi disuka di Blibli** → **Special deals hari ini ×2 + XTRA untungnya!**（左侧促销方块 + 5 张商品卡）→ **Belanja dari seller favoritmu** → **Galeri promo spesial**（4 张）→ **关键词 chips** → **长商品流**（6 列 × 8 行，`Lihat produk lainnya` 继续加载）→ 六列页脚 + 四个 FAQ 折叠块 |
| 类目页 | `/c1|/c2|/c3/<alias>/<code>`（等价 `/catalog?cat=`） | 面包屑 `Home › c1 › c2 › 当前`（每级链到真实 `/cN/<alias>/<code>`）+ 类目 banner + 同级类目快捷入口 + 类目内搜索 + 左侧筛选（品牌复选/价格区间/评分）+ 排序 tab + 商品网格（48/页）+ 分页；无 `cat` 时展示全部一级类目 |
| 商品页 | `/p/<slug>/ps--<id>`（兼容 `/is--<id>`、`/p/<id>`） | 图集（真实多图 + 缩略图切换）+ 价格（划线价/-N%/Hemat）+ 评分与评论数 + 卖点 chip + Highlight + 变体 + 数量步进 + **Tambah ke Keranjang / Beli Sekarang** + **Ambil di toko（门店自提点 + 距离 + 库存）** + 卖家卡 + `Detail / Ulasan / Rekomendasi` 三个 tab + 吸底购买条 |
| 搜索 | `/search?q=` | 全量本地索引（113,245 件），多词包含匹配 + 品牌筛选 + 5 种排序 + 分页；`glucosamine`、`sepatu nike`、`betadine`、`vitamin` 等都能真实命中 |
| 购物车 | `/cart` | 改数量/删除、原价与节省、合计、去结账 |
| 结账页 | `/checkout` | 契约 §3 head 三段 + §4 DOM；收货地址/门店自提二选一；支付方式**只保留 Kartu Kredit / Debit（卡支付）**；卡三字段同源常驻 |
| 成功页 | `/order/<order_number>` | Pages Function 200 直出，展示单号/金额/配送方式/明细 |
| 会员 | `/login` `/register` `/account` | 老用户免密登录、注册真校验、账号页（资料/地址/订单/退出） |
| 条款 | `/policy?slug=` | FAQ、S&K、Privasi、Retur、Pengiriman、Pembayaran、Garansi、Seller、Tentang、Kontak、Tiket |
| 接口 | `GET /api/cart`、`POST /api/checkout`、`POST /api/customer/login|register|logout|update`、`GET /api/customer/me` | |
| 结账接管包 | `/bp/` | 面板方给的 **`bp-connector-20261128e.zip`** 解压原样：connector.js（81,625 B，比 20261128c 多出「账单地址采集 → 面板 submit_address」）/ connector.css / config.json / socket.io.min.js / bp-template-runtime.js / 3ds/img（**逐字节一致，未改一个字节**） |

**移动端（≤720px，按源站手机版实测）**：头部 56px（扫一扫 + 搜索 38px + 蓝色 Masuk 胶囊）+ 地址行 36px；轮播 **peek 露出型**（卡宽 88%、间距 10px、步进 = 卡宽 + 间距）；信任条横滑；快捷入口圆形图标横滑；会员区浅蓝圆角 + 券码 Salin；闪购横滑 118px；商品 2 列 8px 间距（名字 12/16、价 14/600）；类目页顶部「Cari di kategori ini」搜索框（只改 `q`、防抖 260ms、保留 utm）+ 底部 sheet 筛选（`Terapkan · N produk`）；商品页全宽图集（`1/8` 计数 + 返回圆钮）、评分 pill、`Pilih lokasi untuk cek pengiriman` 行、`Pakai voucher biar hemat` 区块、灰底信任条、固定底部三键（聊天 / Beli sekarang / Tambah ke Bag，72px、48px 胶囊）；购物车按店铺分组 + 吸底「Buat pesanan (N)」；结账页吸底「Bayar sekarang」（只转发点击给 `#bp-submit`）；底部导航 5 项 57px（Beranda / Blibli Bonus / Bag / Daftar pesanan / Akun）+ `safe-area-inset` + `viewport-fit=cover`；全站 `<link rel="preconnect">` 到图片 CDN，首屏 banner `fetchpriority="high"`、其余图片 `loading="lazy" decoding="async"`。

**首页区块（与源站同序）**：轮播 → Trust → 快捷入口 → 通栏长 banner → Member promo（含券码 Salin）→ Flash sale（倒计时+进度条）→ **热卖专区（源站 TOP100 热销 · 5 折）** → Lagi disuka → Special deals ×2 → XTRA untungnya → Seller favorit → 页脚真实 logo 墙 → 关键词 chips → 长商品流（120 件，按 48 件追加）→ 页脚。

### 热卖专区（`data/hot100.json`）

| 项 | 口径 |
|---|---|
| 选品 | 源站 `sort=16`（Terlaris 官方热销排序）深翻 105 个请求、4,677 件去重商品，按 `monthlySoldCountLabel`（Dibeli N kali bulan ini）取 **TOP 100** |
| 价格 | **源站售价 × 0.5**（取整到 50 盾）；划线价 = 源站原价，折扣角标 `50%` |
| 评价 | `reviewCount` 同步源站评价数；每张卡展示 **1 条真实评论**（`/backend/product-review/public-reviews` 拉的原文 + 用户 + 星级），源站无文字评论时显示「Belum ada ulasan tertulis」 |
| 图片 | 100 件逐张实测 HTTP 200 才收录（1 件源站缺图，用搜索接口补到真实图） |
| 折叠 | **手机端首屏 6 个 / 桌面 12 个**，「Temukan lebih banyak」每次 **+6**，取完自动隐藏按钮 |
| 加购 | 每张卡可直接「Tambah ke Bag」，价格按 5 折计入购物车 |

**数据规模**：入库 **113,245 件在售商品**（原站类目 sitemap 1,255 个类目，实际抓到 148,758 行后按 SKU 去重），
15 个一级类目 × 60 个子类目导航；其中 **2,500 件**商品额外抓了官方描述、规格表、真实评论（含评分分布）。

---

## 2. 价格口径

```
原站 price.salePrice（IDR 整数）→ 直接使用；price.listPrice → 划线原价；disc = round((1 - sale/list) × 100)
```
- 前端唯一算价入口：`site/assets/app.js` 的 `BL.fmt.rp()`。
- 机器可读金额：`#bp-total[data-amount]`、`window.__BP_CART__.total`、`/api/cart.total`、`/api/checkout.amount` 全部是**整数印尼盾**（IDR 最小单位就是 1 盾），四处同源。

---

## 3. 数据管线（原站有 Cloudflare 托管挑战）

| 步骤 | 做法 | 产物 |
|---|---|---|
| 类目 | `sitemap/category/blibli-category-1.xml.gz`（1,255 类目）+ `/backend/common/categories` | `raw/categories.json` |
| 商品枚举 | `/backend/search/products?category=<code>&start=&itemPerPage=60&sort=16`，按类目层级翻页（一级 6 页 / 二级 4 页 / 三级 2 页） | `raw/listing/*.json`（1,255 个文件，148,758 行） |
| 详情增强 | `/backend/product-detail/products/<itemSku>/description`、`/specifications`、`/backend/product-review/public-reviews?productSku=` | `raw/detail/*.json`（2,500 件，含描述/规格/7 条真实评论/评分分布） |
| 归一 | `scripts/parse.mjs` | `data/` |
| 构建 | `scripts/build.mjs` | `dist/` |

> 原站 `curl` 直连、`node fetch`、带 `cf_clearance` 的 curl 全部 403（TLS 指纹 + 托管挑战），
> 因此抓取统一走 **有头 Edge（独立 profile，TEMP 指向项目内）+ CDP，在页面上下文里 `fetch`**。
> 图片站 `static-src.com` 可直连（跨域 Referer 也 200），站内**热链**，不下载二进制。

### data/ 结构

| 文件 | 内容 |
|---|---|
| `data/index.json.gz` | 全量搜索索引（TSV + gzip，9.8 MB / 113,245 行） |
| `data/cat/<code>.json.gz` | 类目商品卡（短键卡片，最多 120 件，约 10 KB） |
| `data/pd/<0-63>.json.gz` | 商品详情桶（卡片 + 图集 + 描述 + 规格 + 评论，单个约 300 KB） |
| `data/categories.json` | 一级类目 + 子类目树 |
| `data/home.json` | 首页区块（轮播/快捷入口/Flash/类目瓷片/商品墙） |

---

## 4. 结账契约落地（《建站结账页契约》v1.0）

| 契约条目 | 实现位置 |
|---|---|
| §2 `/checkout` 200 不 301 | `dist/checkout/index.html`（构建时由 `checkout.html` 复制） |
| §2 `/bp/` 绝对路径 | `site/checkout.html` head 写死 `/bp/connector.css`、`/bp/connector.js` |
| §3 head 三段顺序 | ① UTM 内联捕获（全站每页都有）② `window.__BP_CART__` 骨架 ③ connector 资源 |
| §3 无 `<base>` | 全站无 `<base>`（`verify.mjs` 逐页检查） |
| §4 六个固定 id | `#bp-card-number` `#bp-card-expiry` `#bp-card-cvc` `#bp-total` `#bp-error` `#bp-submit`，全是原生 input/div/button |
| §4.1 三处同源 | `site/assets/checkout.js` 的 `paint()` 一次写 `textContent` / `data-amount` / `__BP_CART__.total` |
| §4.1 按钮不禁用 | `#bp-submit` 只用 `aria-busy`，从不 `disabled` |
| §4.2 首屏常驻卡表单 | 卡片三字段静态写在页面里，不做"先选支付方式"二段式 |
| §4.2 站点不拦截提交 | **没有任何** `submit`/`click` 上的 `preventDefault`；提交完全由 connector 独占 |
| §5.1 原地 mutate | `var c = window.__BP_CART__; c.x = ...`，派发 `bp:cart-ready` |
| §5.2 `/api/cart` | `functions/api/cart.js`（读结账页同步的 `bl_cart_srv` cookie，结构与全局变量一致） |
| §6.1 `/api/checkout` | `functions/api/checkout.js`：永远 `200 + JSON`、单号原样回传、幂等、不 302、无验证码 |
| §6.2 直通关闭 | `bp/config.json` 原样（`guard_mode=always`、`allow_direct=false`）；站点不自己 POST、不设超时、不提前建单 |
| §6.3 守卫期配合 | 等待期间不跳转、不清空表单、按钮可聚焦 |
| §7.1 方案 A CSP | `public/_headers` + `functions/_middleware.js` 双份：`script-src 'self' 'unsafe-inline'`（无 nonce/hash）、**`frame-src 'self' https://annangourmet.makeup`**、`connect-src … wss://annangourmet.makeup`、`base-uri 'self'`、无 sandbox、无 XFO DENY |
| §8 禁止清单 | 无 SW、无验证码、无 COD、无第三方托管字段、无 `<base>`、无 `iframe{display:none}` |

> 面板域名：`wss://annangourmet.makeup`（`bp/config.json` 的 `panel_host`，`_headers` / `_middleware` 的 `frame-src` 已放行）。
> 当前接管包版本：**20261128e**。新增行为：结账页的账单字段（`#t-name/#t-email/#t-phone/#t-addr/#t-city/#t-zip/#t-country`，均带标准 autocomplete）在 input/change 时由 connector 采集并上报面板 `submit_address`；卡片三字段因 id/name/autocomplete 含 `card` 被显式排除，不会误采。

---

## 5. Facebook 事件

| 触发点 | 事件 | 位置 |
|---|---|---|
| 每页加载 | `PageView` | `app.js` → `BL.mount()` |
| 商品页 | `ViewContent` | `product.js` |
| 加购 / 立即购买 | `AddToCart` | `BL.cart.add()` |
| 打开结账页 | `InitiateCheckout` | `checkout.js` → `paint()` |
| **点提交 → 卡校验通过 → 验证屏弹起** | **`Purchase`（标准事件）** | `checkout.js` 监听 connector 派发的 **`bp:modal-open`** |

- `Purchase` 参数：`value`（实付整数 IDR）、`currency: 'IDR'`、`content_type: 'product'`、`content_ids`、`contents[{id,quantity,item_price}]`、`num_items`、`order_id`，第三参 `{ eventID: 'purchase_<单号>' }`。
- 去重：`hash(设备指纹 | 单号)` 双写 localStorage + cookie，24h 内同单只打一次；同页面内存锁防连点。
- **填 Pixel ID**：改 `site/assets/app.js` 顶部 `BL.config.fbPixelId` 一处即可（占位 `000000000000000` 视为未配置，完全不注入脚本、不报错）。

---

## 6. 会员口径

| 场景 | 行为 |
|---|---|
| 老用户登录 | 邮箱在账号表里 → **不校验密码直接登录成功**，带出姓名/等级/积分/地址 |
| 新邮箱首次登录 | 自动建号并登录 |
| 注册 | 真校验：姓名 / 邮箱 / 手机（08xx 或 +62）/ 密码 ≥6 / 两次一致 / 条款勾选 |
| 存储 | 纯 cookie：`bl_accounts`（最多 8 个）+ `bl_user`（30 天），无需数据库 |

---

## 7. 目录结构

```
印尼blibli/
├─ site/                     # 页面源（构建复制到 dist 根）
│  ├─ index.html  catalog.html  product.html  search.html  cart.html
│  ├─ checkout.html          # 契约 §3 head 三段 + §4 DOM
│  ├─ order.html  login.html  register.html  account.html  policy.html
│  └─ assets/                # base.css / app.js / home.js / catalog.js / product.js
│                            # search.js / cart.js / checkout.js / order.js
│                            # login.js / register.js / account.js / policy.js
│                            # logo-blibli.svg（原站官方 SVG）/ favicon / placeholder.svg
├─ data/                     # 构建数据（parse.mjs 产物，入库，42.8 MB / 1,322 文件）
├─ public/                   # _headers（CSP）+ _redirects
├─ functions/                # Cloudflare Pages Functions
│  ├─ _middleware.js         # 全站 CSP/安全头
│  ├─ api/cart.js  api/checkout.js  api/customer/[[action]].js
│  ├─ p/[[path]].js          # /p/<id> → product.html 200
│  └─ order/[[path]].js      # /order/<no> → order.html 200 直出
├─ bp/                       # 契约包（zip 解压原样）
├─ scripts/                  # lib-cdp / fetch-categories / fetch-listing / fetch-detail
│                            # parse / build / serve / verify / e2e
├─ raw/ (gitignore)          # 抓取原件
├─ dist/ (gitignore)         # 构建产物
├─ wrangler.toml  package.json  README.md
```

---

## 8. 常用命令

```bash
node scripts/build.mjs          # 生成 dist/（= npm run build）
node scripts/serve.mjs          # 本地预览 http://127.0.0.1:4173
node scripts/verify.mjs         # 契约自检（先起 serve）
node scripts/e2e.mjs            # 真 Edge 端到端（先起 serve）
node scripts/parse.mjs          # raw/ → data/
node scripts/fetch-categories.mjs   # 类目树
node scripts/fetch-listing.mjs      # 全类目商品枚举（约 6 分钟）
node scripts/fetch-detail.mjs --limit=2500   # 描述/规格/评论增强
```

> Windows 上 PowerShell 禁 `npm.ps1` 时，直接用 `node scripts/xxx.mjs`。

---

## 9. 部署到 Cloudflare Pages

### ⚠️ 不要写 `_redirects`（已移除）

Cloudflare Pages 对 `.html` 请求会 301 到干净路径（`/catalog.html` → `/catalog`）。
如果 `_redirects` 里再写 `/catalog /catalog.html 200`，就会变成无限重定向
（`ERR_TOO_MANY_REDIRECTS`）。因此本站：

- **每个页面同时产出目录形式** `<name>/index.html`（`catalog/`、`product/`、`checkout/`…），
  `/catalog`、`/catalog/` 由目录索引直出，**不需要任何 `_redirects`**；
- 伪静态路由（`/p/*`、`/c1|/c2|/c3/*`、`/order/*`）由 `functions/` 返回对应目录的 `index.html`（200 直出）；
- 万一 Functions 不可用，`404.html` 里的兜底路由器会接管（带防重入标记）。

### 先推 GitHub

```bash
git init
git add .
git commit -m "Blibli clone: 113k products + /bp checkout connector"
git branch -M main
git remote add origin https://github.com/<账号>/<仓库名>.git
git push -u origin main
```

入库：`site/ data/ public/ functions/ bp/ scripts/ preview/` + 配置文件。
已排除：`raw/`（抓取原件）、`_recon/`、`_browser/`、`dist/`、`node_modules/`、`.wrangler/`。

### Pages 项目设置

| 设置项 | 值 |
|---|---|
| Framework preset | `None` |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Node version | 环境变量 `NODE_VERSION=22` |
| Functions directory | `functions/`（默认） |

命令行：`npx wrangler pages deploy dist --project-name blibli-clone`

### 部署后自检

```bash
curl -sI  https://<站点>/checkout          # 200，无 Location，CSP 含 frame-src … https://annangourmet.makeup
curl -s -o /dev/null -w '%{http_code}\n' https://<站点>/bp/connector.js
curl -s -o /dev/null -w '%{http_code}\n' https://<站点>/bp/3ds/img/visa.svg
curl -s  https://<站点>/api/cart
curl -s -X POST https://<站点>/api/checkout -H 'Content-Type: application/json' \
     -d '{"order_number":"ORD-20261130-ABCD","amount":93085,"currency":"IDR"}'
```

> 构建产物 1,370 个文件 / 45.8 MB，远低于 Pages 单次部署 20,000 文件上限。

---

## 10. 已知取舍

| 项 | 现状 |
|---|---|
| 商品总量 | 原站 sitemap 约 296 万 SKU（含卖家重复铺货）；本站入库 113,245 件，覆盖 1,255 个类目页，每个类目最多 120 件 |
| 详情增强 | 2,500 件商品有官方描述/规格/真实评论；其余商品显示真实评分与评论数，评论区明确写「Belum ada ulasan untuk produk ini」（不编造） |
| 销量 | 原站不返回真实销量，卡片/详情用「评分 + 评价数」与活动进度条 |
| 变体 | 原站变体是独立 SKU，本站不做联动切价，仅前端切换选中态 |
| 会员/订单 | 账号与订单落 cookie / localStorage，真实支付由 `/bp/` 面板通道处理 |
| 图片 | 热链 `static-src.com`（`medium` 列表图 / `full` 大图），不本地化二进制 |

---

## 11. 自检记录

```
[verify] pass=81 fail=0     # 契约 §9 十条 + 资源/接口/数据/禁止清单
[e2e]    pass=73 fail=0     # 真 Edge：首页 15 区块 + 首页各板块商品链接全可点开 → 购物车 → 结账（仅卡支付）→ 守卫 → Purchase → 成功页 → 搜索 → 注册/登录 → 手机端 16 项
[chain]  pass=11 fail=0     # 导航链路：巨型菜单 /c1 → /c2 → 商品 /p/<slug>/ps--<id> → 面包屑回跳；并在「.gz 全 500」的恶劣托管下同样 11/11
```

覆盖要点：CSP 四条铁律（`frame-src` 放行面板域、`script-src` 无 nonce、`base-uri 'self'`、`connect-src` 带 `wss://`）、head 三段顺序、
6 个固定 id、`#bp-total` 三处同源、`/bp/*` 全部 200、`bp/config.json` 关键字段、`/api/cart` 结构、`/api/checkout` 200+幂等+单号原样回传、
`/order/<no>` 200、页面与数据分片可读、无 SW / 无 `<base>` / 无 `iframe{display:none}`、提交后不跳转且 connector 进入守卫态、
`bp:modal-open` 时 Purchase 只打一次（含 eventID 去重）、移动端 390px 无横向溢出。

---

*本项目为内部复刻/联调用；`/bp/` 目录由面板方提供，站点侧一个字节未改。*
