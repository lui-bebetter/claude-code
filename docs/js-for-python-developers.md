# JavaScript / TypeScript 知识手册(面向 Python 开发者)

> **读者背景**:熟悉 Python,不熟悉 JS/TS。全文对照 Python 讲解,示例均可在 Node/Bun REPL 中直接验证。
> **维护约定**:这是持续沉淀的知识文档。新学的知识点**按主题归入对应章节**(而不是按时间追加到文末);没有合适章节时再新增章节;不另建新文件。

---

## 目录

**第一部分:语言与项目背景**

1. [本项目技术栈速览](#1-本项目技术栈速览)
2. [TypeScript 与 .ts / .tsx / .js](#2-typescript-与-ts--tsx--js)

**第二部分:语言核心**

3. [基础语法(对照 Python)](#3-基础语法对照-python)
4. [类型系统:原始类型 vs 对象](#4-类型系统原始类型-vs-对象)
5. [大小写之谜:`number` vs `Number`](#5-大小写之谜number-vs-number)
6. [原型与继承:`Array` vs `Array.prototype`](#6-原型与继承array-vs-arrayprototype)
7. [属性描述符:writable / enumerable / configurable](#7-属性描述符writable--enumerable--configurable)

**第三部分:对象自省与调试**

8. [REPL 输出解码器](#8-repl-输出解码器)
9. [查看对象:`repr` 的等价物](#9-查看对象repr-的等价物)

**第四部分:异步编程**

10. [单线程与事件循环](#10-单线程与事件循环)
11. [Promise](#11-promise)
12. [async / await](#12-async--await)
13. [并发模式](#13-并发模式)

**第五部分:TypeScript 类型系统**

14. [心智模型:被强制执行的 type hints](#14-心智模型被强制执行的-type-hints)
15. [基本标注与类型推断](#15-基本标注与类型推断)
16. [对象形状:interface / type](#16-对象形状interface--type)
17. [结构类型:只看形状不看名字](#17-结构类型只看形状不看名字)
18. [联合类型 / 收窄 / 字面量](#18-联合类型--收窄--字面量)
19. [特殊类型:any / unknown / void / never](#19-特殊类型any--unknown--void--never)
20. [泛型 `<T>`](#20-泛型-t)

**第六部分:实战——读真实源码**

21. [解剖一个真实工具:GlobTool](#21-解剖一个真实工具globtool)

**第七部分:模块系统**

22. [模块与 import 机制(ESM / CommonJS)](#22-模块与-import-机制esm--commonjs)

**附录**

- [附录 A. Python ↔ JS 速查总表](#附录-a-python--js-速查总表)
- [附录 B. 常见坑清单](#附录-b-常见坑清单)

---

## 1. 本项目技术栈速览

- 本仓库 ≈ 99% 是 **TypeScript**:`src/` 下 `.ts` 1364 个 + `.tsx` 552 个,`.js` 仅 19 个。
- 界面层 = **React + Ink**:Ink 是把 React 组件渲染到**终端**的渲染器(React 核心与平台无关,`react-dom` 渲染到浏览器,Ink 渲染到终端)。本项目把 Ink **fork 进了 `src/ink/`** 深度定制,底层用 `react-reconciler` + Yoga(Flexbox)+ ANSI diff。
- 运行时/打包:**Bun + esbuild**(不是 Node + npm)。

```
React(组件/状态/Hooks) ──┬─ react-dom → 浏览器 DOM
                         └─ ink       → 终端文本界面  ← 本项目走这条
```

---

## 2. TypeScript 与 .ts / .tsx / .js

**关系链**:
```
JavaScript (JS)   浏览器/Node/Bun 唯一能直接运行的语言(动态类型)
   │  + 静态类型系统
TypeScript (TS)   = JS + 强制的类型标注;必须编译成 JS 才能运行
   │  + 在代码里写 <标签>
JSX/TSX           在 JS/TS 里直接写 <Box>...</Box> 这种界面标签
```

| 后缀 | 含义 | Python 类比 |
|------|------|------------|
| `.js` | JavaScript 源码,可直接运行 | `.py` |
| `.ts` | TypeScript 源码(纯逻辑),需编译成 `.js` | 带类型的 `.py`,但**必须编译** |
| `.tsx` | TypeScript + **JSX**(可写界面标签) | 无直接对应物 |

`.tsx` 的 `x` 来自 JSX。`.ts` 与 `.tsx` 的区别 = 能不能写 `<标签>`。

**TS 类型 vs Python type hints 的关键差异**:

| | Python type hints | TypeScript 类型 |
|---|---|---|
| 是否强制 | 否(默认仅提示,需 mypy) | **是**,`tsc` 编译期强制检查 |
| 运行时是否存在 | 在 `__annotations__`,但不拦截 | **编译后被擦除**,运行时不存在 |
| 必须编译吗 | 不用 | **必须**(`tsc`/esbuild/Bun) |

> 本项目 `bun run typecheck` = `tsc --noEmit`,相当于 Python 的 `mypy`。

### 2.1 能在 .ts 里写 JS,能在 .js 里写 TS 吗?(不对称!)

核心:**`JS ⊂ TS`(JS 是 TS 的子集)**,所以 `.ts` 装得下 JS,反过来不行。

| 问题 | 能否 | 原因 |
|------|------|------|
| `.ts` 里写纯 JS 代码 | ✅ **可以** | TS 是 JS 的**超集**,每段合法 JS 都是合法 TS |
| `.js` 里写 TS 类型标注(`: number`) | ❌ **不行** | `.js` 按 JS 解析,TS 专属语法直接**语法报错** `TS8010` |
| `.js` 里想要类型 | ✅ 用 **JSDoc 注释**变通 | `// @ts-check` + `/** @type {number} */` |

**方向一:`.ts` 写 JS —— 合法**。纯 JS 文件改名成 `.ts` 照样编译通过(JS 项目迁移 TS 的第一步)。注意区分两种"报错":
```typescript
function add(a, b) { return a + b; }   // strict 下报 TS7006: implicitly has 'any' type
```
这是**类型检查的严格度唠叨**(可调:关掉 `noImplicitAny` 即干净通过),**不是语法非法**。"超集"的含义就是:任何 JS 在语法上都是合法 TS,能否过检查取决于 strict 开多严。

**方向二:`.js` 写 TS 类型 —— 语法层直接拒绝**:
```javascript
let age: number = 30;   // ❌ TS8010: Type annotations can only be used in TypeScript files.
```
错误号 `TS8010` = 解析阶段就拒,不是类型对错问题。JS 引擎不认 `: number`,TS 也不破例。

**变通:`.js` 里用 JSDoc 注释加类型**(给纯 JS 项目渐进加类型的正道):
```javascript
// @ts-check                          ← 开启对本 .js 文件的类型检查
/** @type {number} */
let age = 30;
/** @param {string} name @returns {string} */
function greet(name) { return "hi " + name; }
age = "老了";   // tsc --checkJs 照样抓到 TS2322
greet(123);     // 照样抓到 TS2345
```

> **Python 视角**:Python 没有这个分裂——`age: int = 30` 本身就是合法 Python 语法,直接写在 `.py` 里能跑,不需要单独后缀。TS 的类型是**额外语法**,JS 引擎不认,所以要用独立的 `.ts` 承载;`.js` 只能靠 JSDoc 注释"夹带"类型。

### 2.2 `bun run x.ts` vs `bun run x.js`:运行 ≠ 检查

Bun 两个都能直接跑(内置转译器),但 `.ts` 多一步、且藏着一个大坑:

```
bun run x.js :  源码 ───────────────────────▶ 执行       (本来就是 JS,直接跑)
bun run x.ts :  源码 ──[Bun 内存里剥掉类型]──▶ 纯JS ─▶ 执行  (多一步转译,不落地成文件)
tsc --noEmit :  源码 ──[只检查类型]──▶ 报错/通过           (只检查,不运行)
```

- **区别一**:`.ts` 里的 `: number`/`interface` 等类型语法,Bun 在内存里**当场擦掉**再跑(运行时擦除的实际现场),不生成中间 `.js`。`.js` 无类型可擦,省这步。(传统 `node x.ts` 跑不了;Bun/Deno/新版 Node 自带剥类型转译器才行。)
- **区别二(大坑)**:**`bun run` 不做类型检查!** 它只"剥类型 + 跑"。下面这段类型明显错误,`bun run` 照跑不误、退出码 0:
  ```typescript
  let n: number = 1;
  n = "字符串";        // bun run 照跑;但 tsc --noEmit 报 TS2322
  ```
  类型检查是**独立命令** `tsc --noEmit`(= `bun run typecheck`)干的。

> **Python 视角**:`python s.py` 不会因 mypy 报错而拒跑——这里完全一样:
> `python s.py` ≈ `bun run x.ts`(直接跑,不管类型);`mypy s.py` ≈ `tsc --noEmit`(只检查不跑)。
> 正确工作流是两条命令分工:`bun run` 跑效果,提交前 `tsc --noEmit` 把类型关。

---

## 3. 基础语法(对照 Python)

```python
# Python                          // JavaScript
x = 10                            const x = 10;          // const=不可重新赋值
name = "ab"                       let name = "ab";       // let=可变;别用 var
print(x)                          console.log(x);
len(arr)                          arr.length             // 是属性,不是函数
arr.append(1)                     arr.push(1);
f"hi {name}"                      `hi ${name}`           // 反引号模板字符串
None                              null / undefined
True / False                      true / false           // 小写
and / or / not                    && / || / !
def f(x): return x*2              const f = x => x*2;    // 箭头函数
[n*2 for n in arr]                arr.map(n => n*2)
[n for n in arr if n>0]           arr.filter(n => n > 0)
# 注释                            // 注释   或  /* */
```

要点:
- **用 `{ }` 分代码块**,不靠缩进;语句结尾 `;` 可选。
- **变量必须声明**:`const`(优先)/ `let`(可变)/ `var`(别用)。
- `const` 只是"不能重新赋值",对象内部仍可改。
- **打印 `console.log()`**,取长度 `.length` 属性。

**变量/参数解构**(类似 Python 拆包):
```javascript
const { name, age } = person;   // 从对象取字段
const [a, b] = arr;             // 从数组取前两个
```

> 更完整的逐条对照见 [附录 A](#附录-a-python--js-速查总表)。

---

## 4. 类型系统:原始类型 vs 对象

JS 的值分两大阵营(与 Python "万物皆对象" 不同):

```
原始类型 (primitives) —— 7 种,不是对象,不可变,按值传递:
    number / string / boolean / null / undefined / symbol / bigint
对象 (objects) —— 其余一切:{}、[]、函数、Date… 按引用传递,可变
```

- **原始类型不是对象**,但 `"hi".toUpperCase()` 能用,是因为 **autoboxing(自动装箱)**:临时包成 `String` 包装对象,调完即扔。
- **数字只有一种** `number`(int/float 不分);大整数用 `bigint`。

`typeof`(类比 Python `type()`):
```javascript
typeof 42            // "number"
typeof "hi"          // "string"
typeof true          // "boolean"
typeof undefined     // "undefined"
typeof {}            // "object"
typeof [1,2]         // "object"    ← 数组也是 object!判断数组用 Array.isArray()
typeof function(){}  // "function"
typeof null          // "object"    ← 历史 bug,死记
```

`null` vs `undefined`:`undefined` = 系统给的"还没赋值";`null` = 程序员主动设的"空"。

---

## 5. 大小写之谜:`number` vs `Number`

**根因**:Python 用一个名字 `int` 兼任"类型"和"构造器";JS/TS 把这两个角色拆成两个名字。

| 写法 | 是什么 | 出现场合 |
|------|--------|---------|
| **小写** `number`/`string`/`boolean` | **类型标签**(只是个标注,运行时不存在) | ① TS 类型标注 `let x: number` ② `typeof` 返回的字符串 |
| **大写** `Number`/`String`/`Boolean` | **真实的构造器/转换函数**(全局对象) | 当值用:`Number("42")` 转类型、`Number.isInteger()` 等 |

```typescript
let x: number = Number("42");
//     ▲小写         ▲大写
//   类型标注      当函数调用(转换)
```

判断规则:
- **冒号 `:` 后面 → 小写**(类型标注位置)。
- **被调用 / 取属性 → 大写**(真实的值)。

大写当转换函数(≈ Python 的 `int()`/`str()`/`bool()`):
```javascript
Number("42")   // 42
String(42)     // "42"
Boolean(0)     // false
```

> ⚠️ **类型标注一律用小写**。大写当类型(`let b: String`)指的是"装箱对象类型",几乎永远是错的,Biome 会告警。

---

## 6. 原型与继承:`Array` vs `Array.prototype`

JS 是 **基于原型(prototype)** 的继承,不是 Python 的 **基于类**。

### 6.1 原型链(对应 Python "万物继承自 object")

每个对象有个隐藏指针 `[[Prototype]]` 指向它的原型。访问属性时**顺链往上找**,直到 `Object.prototype`,再上是 `null`:

```
[1,2,3]  →  Array.prototype  →  Object.prototype  →  null
{a:1}    →───────────────────→  Object.prototype  →  null
                                      ▲                ▲
                               所有对象的"祖先"    链的尽头
```

- Python 的根 `object` ⟷ JS 的根 `Object.prototype`。
- Python:实例→类→父类;JS:对象→原型对象→上层原型对象。

### 6.2 `Array` vs `Array.prototype` 是两个东西

| | 是什么 | Python 类比 |
|---|--------|------------|
| `Array` | **构造器**(造数组的工厂):`new Array()`、`Array.from()` | `list` 这个类本身 |
| `Array.prototype` | **方法仓库**:`push`/`map`/`filter` 都挂在这,**所有数组实例共享** | `list` 里定义的方法 |

```javascript
const a = [1,2], b = [3,4];
a.push === b.push                    // true,同一个函数(省内存)
a.push === Array.prototype.push      // true,实例方法来自 prototype
Object.getPrototypeOf([]) === Array.prototype   // true
```

分开是为了**所有实例共享同一份方法、省内存**。调 `a.push(5)` 时,a 自己没有 push,顺原型链到 `Array.prototype` 找到。

**静态方法 vs 实例方法**:
```javascript
Array.from("abc")     // 挂在 Array 上 = 静态方法(类比 Python 类方法)
[1,2,3].map(...)      // 挂在 Array.prototype 上 = 实例方法
```

### 6.3 class 语法(原型的语法糖)

```javascript
class Dog extends Animal {       // extends = 继承
  constructor(name) {            // = __init__
    super(name);                 // = super().__init__()
    this.name = name;            // this = self(隐式,不写进参数)
  }
  speak() { return `${this.name} barks`; }  // 实际挂在 Dog.prototype 上
}
const d = new Dog("Rex");        // 必须有 new!
d instanceof Animal;             // = isinstance(d, Animal)
```

> `class` 只是把方法自动挂到 `.prototype` 上的语法糖,底层仍是原型链。
> `Dog.prototype` = 将来实例的原型;`d.__proto__`(=`Object.getPrototypeOf(d)`)= 实例指向的原型。两者:`d.__proto__ === Dog.prototype`。

---

## 7. 属性描述符:writable / enumerable / configurable

每个属性背后藏着一张**描述符表**。查/设:
```javascript
Object.getOwnPropertyDescriptor(obj, "key")
Object.defineProperty(obj, "key", { ... })
```

### 7.1 数据属性的 4 个字段

| 字段 | 作用 |
|------|------|
| `value` | 属性的值 |
| **`writable`** | 能否用 `obj.x = ...` 改值(只读锁) |
| **`enumerable`** | 是否出现在 `for...in` / `Object.keys` / REPL(可见 vs 隐身) |
| **`configurable`** | 能否 `delete` 删除 / 再修改这张描述符表(终极锁) |

### 7.2 ⚠️ 最大陷阱:两种建属性方式默认值相反

| 方式 | writable | enumerable | configurable |
|------|----------|------------|--------------|
| 普通赋值 `obj.x = 1` | **true** | **true** | **true** |
| `Object.defineProperty` 未写的开关 | **false** | **false** | **false** |

用 `defineProperty` 一定要显式写全开关,否则默认全关。

### 7.3 各开关行为

- `writable: false` → 改值失败。非严格模式**静默失败**,严格模式/ESM 模块**抛错**。
- `configurable: false` → `delete` 返回 false 删不掉;再 `defineProperty` 抛 `Cannot redefine property`。**一旦设 false 基本不可逆**(唯一例外:还能把 writable 由 true 改 false)。
- **内置方法(`push`/`toString`)都是 `enumerable: false`** → 这就是它们在 REPL "隐身" 的原因(见 [§8](#8-repl-输出解码器))。`Object.getOwnPropertyNames(x)` 能列出全部(含隐藏)。

### 7.4 批量上锁

| 方法 | 效果 | Python 类比 |
|------|------|------------|
| `Object.preventExtensions(o)` | 不能加新属性 | — |
| `Object.seal(o)` | 不能加/删,但能改值 | — |
| **`Object.freeze(o)`** | 完全冻结(writable+configurable 全 false) | `frozen dataclass` |

> `freeze` 是**浅冻结**,嵌套对象内部仍可改。

### 7.5 访问器属性(get/set)≈ Python `@property`

描述符的另一种,没有 `value`/`writable`,而是 `get`/`set`:
```javascript
const temp = {
  _c: 0,
  get fahrenheit()  { return this._c * 9/5 + 32; },  // 读时触发 ≈ @property
  set fahrenheit(f) { this._c = (f - 32) * 5/9; },   // 写时触发 ≈ @x.setter
};
temp.fahrenheit = 212;   // 看着像赋值,实际调 set
temp.fahrenheit;         // 看着像读,实际调 get → 212
```
数据属性(value)与访问器属性(get/set)**互斥**,不能并存。

---

## 8. REPL 输出解码器

Node/Bun 打印对象:**`[方括号标签]` 是"身份说明/警告",后面 `{...}`/`[...]` 才是真正的可枚举内容。**

| 输出 | `[...]` 标签含义 | 后面内容 |
|------|----------------|---------|
| `[Function: fn]` | 这是函数,名 fn | — |
| `[Number: 0]` | 装箱数字对象,内值 0 | — |
| `[Object: null prototype] {}` | 该对象**原型是 null**(原型链终点) | `{}` = 无可枚举属性 |
| `Object(0) []` | 数组形态的对象,长度 0 | `[]` = 无元素 |
| `{ a: 1 }` | (无标签 = 普通对象) | 内容 `a:1` |

经典困惑及真相:
```javascript
Array.prototype     // 打印 []  —— 它本身是个特殊空数组(方法仓库),方法被隐藏
[]                  // 打印 []  —— 新建的普通空数组
Array.prototype === []          // false,不是同一对象
Number.prototype    // [Number: 0] —— 内值为 0 的装箱数字对象(数字方法仓库)
Object.prototype    // [Object: null prototype] {} —— 原型链的终点(原型是 null)
Object.getPrototypeOf(Object.prototype)  // null
```

**口诀**:看着空(`{}`/`[]`)≠ 真的空,内置方法不可枚举(`enumerable: false`,原理见 [§7](#7-属性描述符writable--enumerable--configurable))被藏了。想看真相用 `Object.getOwnPropertyNames(x)`。

`Object.create(null)`:造一个**没有原型**的纯净对象(无继承的 `toString` 等),适合当干净的字典/映射表。

---

## 9. 查看对象:`repr` 的等价物

JS 无语言级统一 `repr()`,但有分工不同的替代品:

| Python | JS 对应 | 说明 |
|--------|---------|------|
| `str(x)` | `String(x)` / `x.toString()` | 对普通对象返回无用的 `[object Object]` |
| **`repr(x)`** | **`util.inspect(x)`**(Node/Bun) | **最接近**;REPL/`console.log` 背后用的就是它 |
| `print(x)` | `console.log(x)` | 内部调 `util.inspect` |
| `json.dumps(x)` | `JSON.stringify(x, null, 2)` | 序列化 JSON,**会丢函数/undefined/symbol**,循环引用/BigInt 报错 |
| `__str__` | `toString()` 方法 | 自定义可读显示 |
| `__repr__` | `[util.inspect.custom]()` 方法 | 自定义调试显示 |

```javascript
const util = require("util");
util.inspect(obj, { depth: null });   // depth:null = 无限展开(默认仅 2 层)
console.dir(obj, { showHidden: true });// 连不可枚举的也打印
```

> ⚠️ `util.inspect` 是 **Node/Bun 专属**,浏览器没有(浏览器用 DevTools 的 `console.log` 富显示,或退而用 `JSON.stringify`)。

**选择指南**:
- 看清对象长啥样(=repr)→ `util.inspect(x, {depth:null})` 或 `console.log(x)`。
- 转可读字符串(=str)→ `String(x)`(普通对象会变 `[object Object]`)。
- 序列化存盘/传输(=json.dumps)→ `JSON.stringify(x, null, 2)`(会丢函数)。

---

## 10. 单线程与事件循环

JS **只有一个线程**。遇到耗时操作(网络/IO/定时器)不傻等,而是"登记回调 → 转身干别的 → 好了再回来"。思路同 Python `asyncio`,但:

| | Python asyncio | JavaScript |
|---|---------------|-----------|
| 事件循环 | 手动启动 `asyncio.run(main())` | **运行时自带,一直在转** |
| 异步普及度 | 可选 | 深入骨髓,IO 基本都异步 |
| 真并行 | 有 GIL,可多线程/进程 | JS 代码**纯单线程**,并行靠 Worker |

### 10.1 架构:四个角色

```
            你的 JS 代码(单线程:同一时刻只执行一处)
                          │
                          ▼
        ┌─────────────────────────────────────┐
        │          调用栈  Call Stack          │  ← 函数在这里压栈/出栈、实际执行
        │   ┌───────────────────────────┐     │
        │   │ console.log(...)          │ ←栈顶 │
        │   ├───────────────────────────┤     │
        │   │ main()                    │     │
        │   └───────────────────────────┘     │
        └─────────────────────────────────────┘
              │ 碰到异步 API              ▲ 队列里的回调被取上来执行
              │ setTimeout/fetch/读文件    │
              ▼                           │
        ┌──────────────────┐    ┌─────────┴──────────────────┐
        │   运行时后台      │    │      事件循环 Event Loop     │
        │ 定时器/网络/IO    │───▶│ "栈空了吗?先清微任务,       │
        │ (不占 JS 线程)    │    │   再取一个宏任务"            │
        └──────────────────┘    └────┬──────────────┬─────────┘
            完成后投递回调到 →         │ ①先清空        │ ②再取一个
                            ┌─────────▼─────┐ ┌───────▼──────────┐
                            │  微任务队列    │ │   宏任务队列      │
                            │ Promise/await │ │ setTimeout/IO    │
                            │  .then/.catch │ │ setInterval      │
                            └───────────────┘ └──────────────────┘
                              (优先级高)         (优先级低)
```

| 角色 | 作用 | Python 类比 |
|------|------|------------|
| 调用栈 | 同步代码实际执行处,一次一帧 | 解释器执行栈 |
| 运行时后台 | 真正去「等」的地方,**不占 JS 线程** | asyncio 的 IO 多路复用 |
| 微任务队列 | Promise 后续回调(`.then`/`await` 之后) | 就绪协程 |
| 宏任务队列 | `setTimeout`/IO 等回调 | 定时器/IO 回调 |

### 10.2 执行顺序:三层优先级与循环算法

```
1. 同步代码(调用栈)          ← 一口气跑完
2. 微任务队列(microtask)     ← Promise 的 .then / await 后续
3. 宏任务队列(macrotask)     ← setTimeout / setInterval / IO 回调
```

**事件循环算法**:
```
循环 {
  1. 执行调用栈同步代码,直到栈空
  2. 清空【整个】微任务队列(期间新产生的微任务也一并清完)
  3. (浏览器:此处可能渲染一帧)
  4. 从宏任务队列取【一个】宏任务,压栈执行
  5. 回到 1
}
```

两条铁律:① 同步 > 微任务 > 宏任务;② 每个宏任务后必把微任务**整个清空**才轮下一个宏任务(微任务有插队权)。

入门例子(输出顺序 A → B → C → D):
```javascript
console.log("A");                                  // 同步
setTimeout(() => console.log("D"), 0);             // 宏任务(最后)
Promise.resolve().then(() => console.log("C"));    // 微任务
console.log("B");                                  // 同步
```
> `setTimeout(fn, 0)` 不是"立刻执行",而是"等同步+所有微任务跑完再尽快执行"。

### 10.3 逐步追踪一个综合例子

```javascript
console.log("[1] script 开始");
setTimeout(() => console.log("[2] setTimeout"), 0);          // 宏任务
Promise.resolve()
  .then(() => console.log("[3] promise1"))                   // 微任务
  .then(() => console.log("[4] promise2"));                  // 微任务(等[3]完才登记)
(async () => {
  console.log("[5] async 开始");                             // 同步!
  await null;
  console.log("[6] await 之后");                             // 微任务
})();
console.log("[7] script 结束");
```
**实际输出**:`1 → 5 → 7 → 3 → 6 → 4 → 2`。逐步追踪两条队列(▢=空):

| 步 | 动作 | 输出 | 微任务队列 | 宏任务队列 |
|----|------|------|-----------|-----------|
| 1 | 同步 `log[1]` | **1** | ▢ | ▢ |
| 2 | `setTimeout` 登记 | | ▢ | `[2]` |
| 3 | `.then(cb3)` 登记 | | `[3]` | `[2]` |
| 4 | 进 async,`log[5]` | **5** | `[3]` | `[2]` |
| 5 | 遇 `await`→后半段切微任务 | | `[3,6]` | `[2]` |
| 6 | 同步 `log[7]` | **7** | `[3,6]` | `[2]` |
| — | **栈空→清微任务** | | | |
| 7 | 取`[3]`:`log[3]`,登记 cb4 | **3** | `[6,4]` | `[2]` |
| 8 | 取`[6]`:`log[6]` | **6** | `[4]` | `[2]` |
| 9 | 取`[4]`:`log[4]` | **4** | ▢ | `[2]` |
| — | **微任务清空→取一个宏任务** | | | |
| 10 | 取`[2]`:`log[2]` | **2** | ▢ | ▢ |

观察:`[5]` 在 await 之前是同步的(和 1、7 同批);所有微任务 `[3][6][4]` 都插在宏任务 `[2]` 前面(哪怕 `[2]` 延时为 0);`[4]` 排在 `[6]` 后,因为它要等 `[3]` 执行完才被登记。

### 10.4 单线程阻塞的代价

```javascript
setTimeout(() => console.log("定时器本该 0ms 触发"), 0);
const t = Date.now();
while (Date.now() - t < 1000) {}   // 同步死循环,霸占线程 1 秒
console.log("循环结束");
```
**输出**:`循环结束` →(1 秒后)→ `定时器本该 0ms 触发`。
```
0ms  ████████ while 死循环占满线程 ████████  1000ms
     ↑定时器回调早就躺在宏队列,但栈一直不空,取不出来  ↑栈空才执行
```
> **教训**:CPU 密集型同步计算会**冻结整个程序**(异步、定时器、界面全卡)。重计算丢给 Worker 线程。

---

## 11. Promise

JS 异步写法三代演进:**① 回调**(嵌套地狱,早期)→ **② Promise**(链式)→ **③ async/await**(语法糖,见 [§12](#12-async--await))。Promise 是后两代的基石。

### 11.1 Promise 是什么(内置对象,非原始类型,非第三方库)

| 你可能问的 | 答案 | 解释 |
|-----------|------|------|
| 是「原始类型」吗 | ❌ 不是 | 原始类型只有 7 种;`typeof 一个promise === "object"`,它是**对象** |
| 是语言内置吗 | ✅ 是 | 和 `Array`/`Object` 一样是全局内置构造器,`typeof Promise === "function"`,开箱即用、无需 import |
| 是第三方库吗 | ❌ 现在不是 | 但**历史上曾是**(见下) |

```
2015 之前(ES5)                    2015(ES6/ES2015)起
┌────────────────────┐    ──▶    ┌──────────────────────┐
│ 语言【没有】Promise  │           │ Promise 写进语言标准   │
│ 用第三方库:          │           │ 成为全局内置,无需安装  │
│ Bluebird/Q/when.js  │           │                      │
│ /jQuery.Deferred    │           └──────────────────────┘
└────────────────────┘
   △ 社区先定规范 "Promises/A+" 统一行为,ECMAScript 照它实现、扶正为原生特性
```

**语言核心 vs 环境提供**(易混):
| 东西 | 归属 |
|------|------|
| `Promise`、`async`/`await` | ✅ ECMAScript 语言核心(任何 JS 环境都有) |
| `setTimeout`、`fetch` | ⚠️ **宿主环境**提供(浏览器/Node 各自实现),不算语言核心 |

> 有趣:产生异步的 `setTimeout`/`fetch` 反而不属语言核心,而 `Promise`/`async/await` 才是。呼应 [§10.1](#101-架构四个角色) 架构图里「运行时后台」那层。
> Python 类比:Promise ≈ 内置的 `asyncio.Future`,但比它更核心(连 import 都不用)。

### 11.2 三种状态与链式调用

Promise = "装着未来结果的盒子",3 状态:
```
pending → fulfilled(成功) → .then(value => ...)
        → rejected(失败)  → .catch(err => ...)
状态一旦敲定不可逆
```
```javascript
fetch(url)
  .then(res => res.json())
  .then(data => console.log(data))
  .catch(err => console.log(err))
  .finally(() => console.log("无论成败"));  // ≈ Python finally
```

**为什么能链式:`.then()` 每次都返回一个全新的 Promise**

模式上等同于 Python 的方法链 `"  a,b ".strip().upper().split(",")`——每个方法返回**新对象**,下一个方法就调用在这个新对象上。链式只是省略了中间变量:

```javascript
// 链式写法 = 下面拆开写的"省略中间变量"版
const p0 = Promise.resolve("张三");
const p1 = p0.then(name => name + ",你好");   // p1 是【新】Promise
const p2 = p1.then(msg  => msg + "!!");       // p2 又是【新】Promise
p0 === p1   // false(p1 === p2 也是 false)—— 三个不同的盒子
p2.then(v => console.log(v));                 // → 张三,你好!!
```

与 Python 方法链的不同:`.strip()` 返回的新字符串**立刻有值**;`.then()` 返回的新 Promise 是**先创建、值后填**的占位盒子(REPL 可直接观察):

```javascript
const p = new Promise(r => setTimeout(() => r(42), 1000));
console.log(p);                          // Promise { <pending> } ← 盒子已存在,还空着
setTimeout(() => console.log(p), 1100);  // Promise { 42 }        ← 1秒后值填进去了
```

回调之后作为微任务执行,**它的返回值决定占位盒子怎么敲定**:

| 回调里发生什么 | 新 Promise 的结果 |
|---|---|
| `return 普通值` | fulfilled,值=该值(**自动装箱** ≈ `Promise.resolve(值)`) |
| `return 一个Promise` | **跟随它**(自动展开,不会套娃成 `Promise<Promise<T>>`) |
| `throw 异常` | rejected,错误顺链传给下游 `.catch` |
| 没写 `return` | fulfilled,值=`undefined`(常见疏忽) |

第二条规则正是 fetch 链能工作的原因:`res.json()` 返回的是 Promise,自动展开后下一棒 `.then(data => ...)` 拿到的是**数据本身**而不是 Promise:

```
fetch(url) ─p0→ .then(res=>res.json()) ─p1→ .then(data=>…) ─p2→ .catch(…) ─p3→ .finally(…)
                每节:吃进一个 Promise,吐出一个【新】Promise —— 流水线接力
```

`.catch(f)` 就是 `.then(undefined, f)` 的简写,同样返回新 Promise,所以链条可以在 catch 之后**继续**(catch 的返回值成为下游的正常值,= 兜底);`.finally` 透传上游的值,自己的返回值被忽略。

```javascript
Promise.reject(new Error("挂了")).catch(e => "兜底值").then(v => console.log(v)); // "兜底值"
Promise.resolve(42).finally(() => "我被忽略").then(v => console.log(v));          // 42
```

> Python 对照:`future.add_done_callback(cb)` 返回 `None`,**不能链**;JS 的设计是每次回调注册都返回新 Future,这才有了流水线写法。"返回 Promise 自动展开"与 `await` 的解包行为同源(async/await 正是 then 链的语法糖,见 §12.1)。

> **与 Python 的关键区别**:JS 的 Promise 是**急性子**(创建即开始执行);Python 协程是**懒**的(不 await 不执行)。这是理解 [§13 并发模式](#13-并发模式)的钥匙。

### 11.3 `new Promise` 怎么用

**结构**:
```javascript
const p = new Promise((resolve, reject) => {
  //                     │         │
  //                     │         └─ 调用它 → rejected(失败),参数当「错误」
  //                     └─────────── 调用它 → fulfilled(成功),参数当「结果」
  //   ↑ 这个函数叫 executor,new 的瞬间【立即同步】执行(不是异步!)
});
```
- executor 自动收到 `resolve`/`reject` 两个开关函数;成功调 `resolve(结果)`,失败调 `reject(错误)`。
- Python 类比:`resolve(v)` ≈ `future.set_result(v)`,`reject(e)` ≈ `future.set_exception(e)`。

**核心用途:把「回调式 / 定时器」老 API 包成 Promise(才能 await)**
```javascript
// (a) sleep —— JS 没有内置 sleep
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
await sleep(1000);

// (b) promisify —— 把 Node 回调式 API 包成 Promise
function readFileP(path) {
  return new Promise((resolve, reject) => {
    fs.readFile(path, "utf8", (err, data) => {
      if (err) reject(err);     // 出错 → reject
      else     resolve(data);   // 成功 → resolve
    });
  });
}
const text = await readFileP("a.txt");
```
> 实务里用 `util.promisify(fs.readFile)` 自动做这件事;手写版帮你理解底层。

**什么时候【不】需要 new Promise**:数据源本身已返回 promise(如 `fetch`、async 函数)→ 直接用,别再 `new Promise` 包一层(反模式)。判断:回调/事件/定时器源 → 需要包;已是 promise → 不用。

**五个必知行为/坑**:
```javascript
// ① executor 立即同步执行:下面 A→B→C 连着打印,只有 .then(D) 是微任务排最后
console.log("A"); new Promise(r=>{ console.log("B"); r(); }).then(()=>console.log("D")); console.log("C");

// ② 只有第一次 settle 生效,后面忽略(状态不可逆)
new Promise((res,rej)=>{ res("第一次"); res("第二次"); rej(Error()); });  // 永远是"第一次"

// ③ executor 里 throw = 自动 reject
new Promise(()=>{ throw new Error("boom"); }).catch(e=>console.log(e.message)); // 能抓到

// ④ 忘记调 resolve/reject → 永久 pending,await 永久挂起(最隐蔽的 bug,不报错不结束)
const stuck = new Promise(()=>{ /* 啥也没调 */ });  // ☠️

// ⑤ resolve 一个 Promise → 自动展开/等待它,不会套娃成 Promise<Promise<T>>
new Promise(res => res(innerPromise));  // outer 跟随 inner
```

一图总结:
```
        const p = new Promise( (resolve, reject) => { ... } )
                                   │ ← new 瞬间【立即同步】运行
                  干异步活儿 ──┬── 成功 resolve(值) ──┬── fulfilled → .then(v=>…)
                              └── 失败 reject(错)/throw ── rejected → .catch(e=>…)
                  (回调是微任务;状态只敲定一次,不可逆;忘了 settle 就永久 pending)
```

---

## 12. async / await

写得像同步的异步(几乎照搬 Python):

```javascript
async function loadUser() {
  try {
    const res  = await fetch("/user");   // 暂停等待,但不阻塞线程
    const user = await res.json();
    return user;                          // async 函数返回值自动包成 Promise
  } catch (e) { console.log("出错:", e); }
}
```

| 概念 | Python | JavaScript |
|------|--------|-----------|
| 异步函数 | `async def f()` | `async function f()` |
| 等待 | `await x` | `await x` |
| 并发收集 | `asyncio.gather(...)` | `Promise.all([...])` |
| 睡眠 | `await asyncio.sleep(1)` | `await new Promise(r=>setTimeout(r,1000))` |
| 启动循环 | `asyncio.run(main())` | 不需要,直接调 `main()` |

### 12.1 拆解:await 把函数「剪开」

`await` 把所在函数从 await 处剪开,后半段变成 `.then` 回调(微任务):
```
   async/await 写法                       等价的 Promise 逻辑
┌──────────────────────────┐      ┌─────────────────────────────────┐
│ async function f() {      │      │ function f() {                  │
│   console.log("a");       │  ≈   │   console.log("a");             │
│   const x = await g();    │      │   return g().then(x => {        │
│   console.log("b", x);    │      │     console.log("b", x); ←后半段 │
│ }                         │      │   });                           │
└──────────────────────────┘      └─────────────────────────────────┘
```

要点:
- `async` 函数**永远返回 Promise**(`return 42` 实为 `Promise<42>`)。
- `await x` 只暂停**它所在的 async 函数**,不阻塞线程——线程趁机去干别的。
- 错误用普通 `try/catch/finally` 抓(对照 §11.2 链式的 `.catch/.finally`)。
- `await` 只能在 `async` 函数(或模块顶层)里用。

---

## 13. 并发模式

### 13.1 串行 vs 并发

```javascript
// ❌ 串行(总耗时 = 各任务之和 ≈ 300ms)
await task("A",100); await task("B",100); await task("C",100);

// ✅ 并发(总耗时 = 最慢的 ≈ 100ms)—— 互不依赖的任务一定这样写
await Promise.all([task("X",100), task("Y",100), task("Z",100)]);
```

```
串行 await(每个 100ms,总 ≈ 300ms):
  A ████████░░░░░░░░░░░░░░░░   (0→100)
  B ░░░░░░░░████████░░░░░░░░   (100→200)
  C ░░░░░░░░░░░░░░░░████████   (200→300)

Promise.all 并发(总 ≈ 100ms):
  X ████████ ┐
  Y ████████ ├ 同时开跑,一起等(Promise 急性子:一创建就在跑)
  Z ████████ ┘   (0→100)
```

原理:Promise 是急性子([§11.2](#112-三种状态与链式调用)),三个一写出来就同时在跑,`Promise.all` 只是一起等。
**口诀:互不依赖的异步操作一律 `Promise.all` 并发,别串行 await。**

### 13.2 四个并发工具

| 方法 | 行为 | Python 类比 |
|------|------|------------|
| `Promise.all` | 全成功才成功;一个失败即整体**立刻**失败 | `asyncio.gather()` |
| `Promise.allSettled` | 等全部结束,不管成败,逐个报告 `{status,…}` | `gather(return_exceptions=True)` |
| `Promise.race` | 返回最先敲定的(无论成败) | `wait(FIRST_COMPLETED)` |
| `Promise.any` | 返回最先成功的;全失败才失败 | — |

`race` 常用于**超时控制**:`await Promise.race([ fetchData(), timeout(100) ])` —— 慢请求 vs 超时闹钟,谁先到用谁。

---

## 14. 心智模型:被强制执行的 type hints

**一句话:TS = 被强制执行 + 运行时擦除 + 按形状匹配的 Python type hints。** 你已会 Python 类型提示,概念懂了 80%。三个关键差异:

| | Python type hints | TypeScript |
|---|---|---|
| 强制吗 | 否,mypy 可选 | **是**,`tsc` 不过不给编译 |
| 运行时存在吗 | 在 `__annotations__` 里 | **擦除**,运行时啥都没有 |
| **按什么匹配** | **按名字**(nominal,大体上) | **按形状**(structural,见 §17)|

```python
def greet(name: str) -> str:  return "你好," + name      # Python
```
```typescript
function greet(name: string): string { return "你好," + name; }  // TS
```

---

## 15. 基本标注与类型推断

**能推断的就别手写**(TS 推断很强):
```typescript
let age: number = 30;     // 能写
let age = 30;             // 但通常这样——自动推断为 number
let city = "北京";         // 推断 string
```

基本类型对照(JS 数字不分 int/float,见 §4):

| Python | TS | 备注 |
|--------|-----|------|
| `int` / `float` | `number` | 不分整数浮点 |
| `str` | `string` | |
| `bool` | `boolean` | |
| `None` | `null` / `undefined` | 两个 |
| `list[int]` | `number[]` 或 `Array<number>` | 两种写法等价 |
| `tuple[str, int]` | `[string, number]` | 元组 |
| `dict[str, int]` | `Record<string, number>` | |

真实报错(`tsc --strict` 实测):
```typescript
let age: number = 30;
age = "老了";       // ❌ TS2322: Type 'string' is not assignable to type 'number'
greet(123);         // ❌ TS2345: Argument of type 'number' is not assignable to ... 'string'
```

### 15.1 实务:类型注解从哪来(很少手写)

手写所有注解很累,但实践中**极少全手写**。类型主要三个来源:

**①推断**:编译器自动算,局部变量/返回值多数不用写(上面已讲)。社区惯例"能推断就别写",比 mypy 更激进。

**②派生(本项目主力)**:从"已有的东西"反推,绝不写两遍 —— 单一事实来源。本项目实测用量:`z.infer<>` 181 处、`ReturnType<typeof>` 323 处、`Omit/Pick/Partial` 204 处、`satisfies` 178 处。
```typescript
type InputSchema  = ReturnType<typeof inputSchema>   // 从 schema 函数反推
export type Output = z.infer<OutputSchema>           // 从 Zod schema 反推(GlobTool §21.2)
```
写一份 Zod schema(本就要做运行时校验),类型白送。≈ Python Pydantic 一物两用。

**③编辑器/AI**:TS 语言服务可一键「Infer return type」、补全;Copilot 直接生成。≈ Pylance。

**真正的代码生成(codegen)——从外部来源生成 .ts**:

| 来源 | TS 工具 | Python 对应 |
|------|---------|------------|
| JSON / JSON Schema | quicktype | datamodel-code-generator |
| OpenAPI | openapi-typescript | datamodel-code-generator |
| GraphQL | graphql-code-generator | — |
| 数据库 | Prisma / Drizzle / Kysely | SQLModel / SQLAlchemy |
| **Protobuf** | **ts-proto**(本项目用) | betterproto |
| 发布库的类型 | `tsc --declaration` → `.d.ts` | stubgen → `.pyi` |

> **本项目实测结论**:绝大多数类型是**人设计 + 大量派生**,非 codegen。唯一真·生成的是 `src/types/generated/` 下 **4 个** protobuf 文件(`protoc-gen-ts_proto` 从 `.proto` 生成,头部标 `// Code generated ... DO NOT EDIT`,遥测/事件类型),全项目 ~1900 文件仅此。注释为人工撰写。

---

## 16. 对象形状:interface / type

```python
@dataclass                 # Python
class User:
    name: str
    age: int
    email: str | None = None
```
```typescript
interface User {           // TS
  name: string;
  age: number;
  email?: string;          // ? = 可选,等价于 email: string | undefined
}
const u: User = { name: "王五" };
// ❌ TS2741: Property 'age' is missing in type '{ name: string; }' but required in type 'User'
```

`interface` vs `type`:描述对象形状两个都行;`type` 还能给**任意**类型起别名(联合/元组/原始类型),`interface` 专长是对象、可被 `extends` 继承。**经验法则**:对象形状用 `interface`,起别名/联合用 `type`。

> Python 类比:`interface` 更像 `TypedDict`/`Protocol`(只描述形状、运行时擦除),不像 `@dataclass`(还是个运行时真实的类)。

### 16.1 函数类型:用 type 描述"函数长什么样"

`type` 不止能描述对象,也能描述**一个函数的签名**(参数 + 返回值),≈ Python 的 `Callable`:

```typescript
type SetJSX = (args: { jsx: ReactNode } | null) => void
//             ▲参数类型                          ▲返回值类型
```
| TS | 含义 | Python |
|----|------|--------|
| `(x: T) => R` | 接收 `T`、返回 `R` 的函数**类型**(非实现) | `Callable[[T], R]` |
| `=> void` | 不返回有用值,纯副作用 | `-> None` |

要点:
- 这是**函数的类型**,不是函数本身——只规定形参类型和返回类型,不含函数体。
- 参数本身可以是联合/对象/可选:`(args: {...} | null) => void` 表示"参数要么是个对象、要么是 null"。
- 真实例(`Tool.ts` 的 `SetToolJSXFn`)结合了:函数类型 + 参数是 `对象 | null` + 对象里混合必填/可选(`?`)字段 + 字面量类型(`shouldContinueAnimation?: true` 只能 true 或省略)+ 字段上的 JSDoc 注释。一个类型就把 §16/§18 全用上了。

---

## 17. 结构类型:只看形状不看名字

Python 程序员最易想错处。Python 的 `isinstance(x, User)` 看"血统/名字";**TS 只看形状对不对**——像 `Protocol` 的鸭子类型,但它是 TS 的**默认行为**:

```typescript
interface Point { x: number; y: number; }
function dist(p: Point) { return Math.sqrt(p.x**2 + p.y**2); }

const a = { x: 3, y: 4 };          // 从没声明是 Point
dist(a);                            // ✅ 形状一样就行

interface Vec2 { x: number; y: number; }   // 名字不同,形状相同
dist({ x: 1, y: 2 } as Vec2);       // ✅ Vec2 根本没"继承"Point

dist({ x: 3 });                     // ❌ 唯一报错:少了 y
```
实测:**只有缺 `y` 那行报错**,其余全过。记住:**TS 看形状不看出身。**

---

## 18. 联合类型 / 收窄 / 字面量

联合 `A | B` 与现代 Python(3.10+)**同语法**:
```python
def format(id: str | int) -> str: ...       # Python
```
```typescript
function format(id: string | number): string {     // TS
  if (typeof id === "string") return id.toUpperCase();  // 此分支 TS 确信是 string
  return id.toFixed(2);                                 // 走到这确信是 number
}
```
`typeof`/`instanceof`/`in` 检查会让 TS **自动收窄**(narrowing)——同 Python `isinstance` 后类型变窄。

**字面量类型**(≈ Python `Literal`):
```typescript
type Direction = "up" | "down" | "left" | "right";
let d: Direction = "up";   // ✅
d = "北";                   // ❌ 不在允许的字面量里
```

---

## 19. 特殊类型:any / unknown / void / never

| TS | 含义 | Python 类比 |
|----|------|------------|
| `any` | **关掉检查**的逃生舱,啥都行(危险) | 不写 hint / `Any` |
| `unknown` | "不知道类型",**必须先收窄才能用**(安全版 any) | 无直接对应 |
| `void` | 函数无返回值 | `-> None` |
| `never` | 永不返回(死循环/总抛错) | `NoReturn` / `Never` |

```typescript
let a: any = 5;  a.foo.bar.baz;     // ✅ 不报错——any 等于关检查(危险)
let u: unknown = 5;  u.toFixed(2);  // ❌ 必须先 if (typeof u === "number") 收窄
```
> 经验:能不用 `any` 就不用,它让整片代码退回无类型 JS。`catch (e: unknown)` 是推荐写法(见 §21)。

### 19.1 `as` 类型断言(同属逃生舱)

`值 as T` = **你对编译器担保"这就是 T",让它别再自行推断**,≈ Python `typing.cast`:
```python
return cast(BuiltTool, {**TOOL_DEFAULTS, **d})       # Python
```
```typescript
return { ...TOOL_DEFAULTS, ...def } as BuiltTool<D>  // TS
```
- 用途:当构造/合并的产物 TS **推不出**恰好等于目标类型时手动搭桥(`buildTool` 即此例)。
- ⚠️ **代价**:纯编译期,运行时**不做任何检查**——断言错了也不拦,等于关掉该处类型保护。和 `any` 同属逃生舱,用时最好配注释说明为何安全。

---

## 20. 泛型 `<T>`

### 20.0 心智模型:给类型也开一个"参数"

"泛型"≠"任意类型"。它的真正含义:**函数用 `()` 接收值参数,泛型用 `<>` 接收"类型"参数**,调用时把类型填进去(通常自动推断)。

存在意义——在"只写一份代码"和"保住输入↔输出类型联系"之间两全:

```typescript
// 困境①:any → 类型联系断了
function firstAny(arr: any[]): any { return arr[0]; }
const x = firstAny(["a","b"]);  x.toFixed(2);   // x:any,字符串无 toFixed 却【不报错】,运行时炸

// 解法:泛型 → 输入输出绑在一起
function first<T>(arr: T[]): T { return arr[0]; }
const y = first(["a","b"]);     // T 推断为 string → y:string
y.toFixed(2);                   // ❌ TS2551: Property 'toFixed' does not exist on type 'string'
```
`any` 把"输入是 string"扔了;泛型用 `T` 记住并传给返回值。困境②(每种类型写一份 `firstString`/`firstNumber`)则是放弃复用。

### 20.1 泛型函数与类型推断

```typescript
function first<T>(arr: T[]): T { return arr[0]; }
//             ▲类型参数      ▲T 的数组   ▲返回 T(与入参同一个 T → 绑定)
```
- `<T>` 像个装"类型"的变量,名字随意(`T` 是惯例)。
- `T` 在**调用时**填入,且 TS 多数能**自动推断**,平时不用写尖括号:
```typescript
first([1, 2, 3]);     // 自动 T=number
first(["a", "b"]);    // 自动 T=string
first<string>(["a"]); // 也能手动指定,通常多余
```
Python:`def first[T](arr: list[T]) -> T`(3.12)或 `T = TypeVar("T")` 老写法。

多个类型参数各自独立:
```typescript
function mapArr<T, U>(arr: T[], f: (x: T) => U): U[] { return arr.map(f); }
mapArr([1,2,3], n => `#${n}`);   // T=number, U=string → string[]
```

### 20.2 泛型约束 `<T extends X>`

不约束就**用不了 T 的属性**(TS 不知道 T 是什么):
```typescript
function lenBad<T>(v: T): number { return v.length; }   // ❌ TS2339: 'length' does not exist on type 'T'
function len<T extends { length: number }>(v: T): number { return v.length; }  // ✅ 约束后可用
```
`extends` 在 `<>` 里是**约束(下限)**,不是 class 继承(§6.3)——同词两义。≈ Python `TypeVar("T", bound=...)`。

真实例:`buildTool<D extends AnyToolDef>(def: D): BuiltTool<D>`。用泛型而非 `def: AnyToolDef`,是为了让 `D` 捕获**调用点的精确类型**,使返回 `BuiltTool<D>` 随每个工具精确变化(写死会抹平精度)。

### 20.3 泛型类型 / 接口:`Array<T>`、`Promise<T>` 就是这个

类型本身也能带参数:
```typescript
interface Box<T> { value: T; }
const a: Box<string> = { value: "hi" };
```
**关键**:你天天见的 `Array<number>`、`Promise<Response>` 就是泛型类型——把 `T` 填成具体类型而已,不是特殊语法。Python 对应 `list[int]`、`Awaitable[str]`、`class Box[T]`。

### 20.4 压轴:`keyof` + 泛型 = 类型安全取属性

工具类型(`Pick`/`Omit`,方向①)背后的核心套路:
```typescript
function get<T, K extends keyof T>(obj: T, key: K): T[K] { return obj[key]; }
const user = { name: "张三", age: 30 };
get(user, "name");     // 返回 string
get(user, "gender");   // ❌ TS2345: '"gender"' 不能赋给 '"name" | "age"'
```
- `keyof T` = T 所有键的联合(此处 `"name" | "age"`)。
- `K extends keyof T` = key 必须是真实存在的键。
- `T[K]` = 该键的类型(索引访问)。
> `keyof` / 索引访问这类**类型级运算**是 Python 类型系统没有干净对应物的地方,TS 走得更远。

### 20.5 回到真实代码

| 写法 | 是什么 |
|------|--------|
| `Array<number>`、`Promise<Response>` | 泛型**类型**(§20.3) |
| `function first<T>(...)` | 泛型**函数**(§20.1) |
| `buildTool<D extends AnyToolDef>(def): BuiltTool<D>` | 泛型函数 + **约束**(§20.2)+ D 捕获精确类型 |
| `z.infer<typeof schema>` | 泛型类型,反推出 schema 的 TS 类型 |
| `BuiltTool<D>` | 泛型类型别名 |

---

## 21. 解剖一个真实工具:GlobTool

把前面全部零件拼到真实代码上。样本:**`src/tools/GlobTool/GlobTool.ts`**(就是"按模式找文件"那个工具,全文仅约 200 行)。下面按概念拆,行号可点。

### 21.1 imports:ESM + `.js` 后缀坑 + `type` 导入

```typescript
import { z } from 'zod/v4'
import type { ValidationResult } from '../../Tool.js'   // 注意:.ts 文件却写 .js!
import { buildTool, type ToolDef } from '../../Tool.js'
```
- **`.ts` 源码里 import 却写 `.js` 后缀**(项目铁律,见 CLAUDE.md):写的是编译**之后**的文件名。
- **`import type { ... }`**:只导入"类型",编译后整行消失(运行时擦除,§14)。`import { buildTool, type ToolDef }` 混合写法:`buildTool` 是真实值要保留,`ToolDef` 是类型会被擦。
- Python 类比:`from ..tool import ValidationResult`,但 TS 区分"导入的是值还是纯类型"。

### 21.2 Zod schema ≈ Pydantic:一份定义,两种身份

```typescript
const inputSchema = lazySchema(() =>
  z.strictObject({
    pattern: z.string().describe('The glob pattern to match files against'),
    path: z.string().optional().describe('The directory to search in...'),
  }),
)
type InputSchema = ReturnType<typeof inputSchema>     // ← 从函数返回值反推类型
export type Output = z.infer<OutputSchema>            // ← 从 schema 反推类型
```
- **Zod = 运行时校验库,≈ Python 的 Pydantic**。`z.string()`/`.optional()`/`.describe()` 链式声明字段(对照 Pydantic 的 `Field(...)`)。`strictObject` = 多余字段报错。
- **杀手锏:同一份 schema 同时给你「运行时校验」+「编译期类型」**。`z.infer<OutputSchema>` 把 Zod schema 反推成 TS 类型(用到泛型 §20)。`ReturnType<typeof fn>` 是工具类型:取函数返回值的类型。
- Python 对照:Pydantic 里 `class M(BaseModel)` 既能 `M.model_validate(data)`(运行时校验)又能当类型标注用——Zod + `z.infer` 是 JS 世界拼出的同款"一物两用",只是类型那一半要显式 `z.infer` 抽出来。

### 21.3 `buildTool({...})`:泛型工厂 + `satisfies`

```typescript
export const GlobTool = buildTool({
  name: GLOB_TOOL_NAME,
  isReadOnly() { return true },
  get inputSchema(): InputSchema { return inputSchema() },   // getter,§7.5
  async call(input, ctx) { ... },
  // ...一大堆方法
} satisfies ToolDef<InputSchema, Output>)
```
- `buildTool<D extends AnyToolDef>(def: D)`(`Tool.ts:783`)是**泛型函数**:`D` 自动推断成你传入对象的精确类型。
- **`satisfies ToolDef<...>`**:检查这个对象**符合** `ToolDef` 接口,但**不把它拓宽**成 `ToolDef`——保留每个字段的精确类型。(`: ToolDef` 标注会丢失精度,`satisfies` 是"既检查又保真"。)
- 整个对象 ≈ Python 里"注册一个带元数据和一堆方法的处理器",方法直接写成对象的成员函数。

### 21.4 联合类型当返回值:`ValidationResult`

`validateInput` 的返回类型 `Promise<ValidationResult>`,而(`Tool.ts:95`):
```typescript
export type ValidationResult =
  | { result: true }                                   // 成功:只有 result
  | { result: false; message: string; errorCode: number }  // 失败:带错误信息
```
- 教科书级**联合类型**(§18):成功/失败是两种不同形状。调用方先看 `result` 再决定能不能读 `message`——这叫**可辨识联合**(discriminated union)。
- Python 类比:与其抛异常,不如返回 `{"result": True}` 或 `{"result": False, "message": ...}`,而且类型系统强制你先判断。

### 21.5 方法体里的语法点(全是前面学过的)

```typescript
async validateInput({ path }): Promise<ValidationResult> {   // 参数解构 §3
  if (path) {                                  // 可选字段收窄 §18(path 是 string|undefined)
    try {
      stats = await fs.stat(absolutePath)      // async/await §12
    } catch (e: unknown) {                     // unknown 而非 any §19
      if (isENOENT(e)) { ... }
    }
  }
  return { result: true }
}
async call(input, { abortController, getAppState, globLimits }) {
  const limit = globLimits?.maxResults ?? 100  // ?. 可选链 + ?? 空值合并
  const filenames = files.map(toRelativePath)  // .map §3
  const output: Output = { filenames, durationMs: Date.now() - start, numFiles: filenames.length, truncated }
  return { data: output }                       // 形状必须匹配 Output(§17 结构类型)
}
```
- `globLimits?.maxResults ?? 100`:`?.` = 前者为 null/undefined 就短路返回 undefined;`??` = 左侧 null/undefined 才取右侧(注意 `??` 不像 `||`,`0`/`""` 不会被当默认值踢掉)。
- `catch (e: unknown)`:TS 强制你把异常当 `unknown`,用前先收窄(`isENOENT(e)`),比 Python 裸 `except` 更安全。
- `const output: Output = {...}`:这里少写一个字段,**结构类型(§17)**当场报错——这就是类型系统的价值。

### 21.6 预告:`ToolDef` 里的工具类型(下一课方向①)

```typescript
export type ToolDef<Input = AnyObject, Output = unknown, ...> =
  Omit<Tool<...>, DefaultableToolKeys> & Partial<Pick<Tool<...>, DefaultableToolKeys>>
```
`Omit` / `Pick` / `Partial` 就是**工具类型**——TS 改造已有类型的"列表推导式"(从 `Tool` 这个大接口里挑字段、剔字段、变可选),拼出 `ToolDef`。这是下一课的内容。

> **小结**:一个 200 行的真实工具,集齐了 imports/`.js` 坑、Zod≈Pydantic、`z.infer` 一物两用、泛型 + `satisfies`、联合类型返回、解构、`async/await`、`unknown`、`?.`/`??`、结构类型校验。读懂它 = 能读懂这个仓库里几十个同构的工具。

---

## 22. 模块与 import 机制(ESM / CommonJS)

### 22.1 最大差异:JS 有**两套**模块系统(Python 只有一套)

| | ESM(现代标准,本项目用) | CommonJS(Node 老传统) |
|---|---|---|
| 导出 | `export const x = 1` | `module.exports = {...}` / `exports.x = 1` |
| 导入 | `import { x } from './m'` | `const { x } = require('./m')` |
| 加载时机 | **静态**,编译期确定,必须在顶层 | 运行时调用 `require()`,可写在 `if` 里 |
| 一眼认出 | `import`/`export` 关键字 | `require(...)` / `module.exports` |

> CLAUDE.md 里"条件 `require(...)` 拉取 ANT-ONLY 代码"用的就是 CommonJS:`require()` 是普通函数调用,能按条件加载;ESM 的 `import` 是静态的,必须在顶层。`src/` 基本全是 ESM。

### 22.2 ESM 导出/导入形态(对照 Python)

```typescript
export const VERSION = "1.0";           // 命名导出(可多个)
export default function main() {...}     // 默认导出(每模块最多一个)

import { VERSION } from "./m";           // 命名导入
import { VERSION as V } from "./m";      // 重命名
import main from "./m";                  // 默认导入(名字随便取)
import main, { VERSION } from "./m";     // 默认 + 命名
import * as m from "./m";                // 命名空间,用 m.VERSION
import type { ToolDef } from "./m";      // TS:只导类型,编译擦除
```

| Python | JS (ESM) | 说明 |
|--------|----------|------|
| `from m import sqrt` | `import { sqrt } from './m'` | 命名导入 |
| `from m import sqrt as s` | `import { sqrt as s } from './m'` | 重命名 |
| `import m`(再 `m.sqrt`) | `import * as m from './m'` | 整个模块当命名空间 |
| `from m import *` | ❌ 无真正等价 | JS 不把成员灌进当前作用域 |
| **(无)** | `import x from './m'` | **默认导出**,Python 无此概念 |
| `__init__.py` 汇总转发 | `export { x } from './x'`(**barrel**) | 再导出 |

> 默认导出是 Python 没有的:模块指定"主角",导入方自己起名。本项目多用**命名导出**(利于工具重命名/查找)。

### 22.3 路径解析(三类)

```typescript
import { glob } from "../../utils/glob.js";  // ① 相对:./ 或 ../
import { z } from "zod/v4";                  // ② 裸名 → node_modules(≈ pip 包)
import { buildTool } from "src/Tool.js";     // ③ 本项目:src/ 开头(tsconfig baseUrl)
```

⚠️ 两个 Python 没有的坑:
1. **相对导入必须带 `./`**。`from "utils"` 会被当成找 node_modules 的包,而非同目录的 `utils.ts`。
2. **`.ts` 里写 `.js` 后缀**(§2.1):ESM 要求写明扩展名,写的是编译**之后**的名字。

### 22.4 三个与 Python 不同的语义(均已实测)

**① Live binding(实时绑定)—— 最反直觉**

导入进来的不是值的拷贝,而是对原变量的**实时只读视图**:
```typescript
import { count, inc } from "./counter";   // export let count = 0
console.log(count);   // 0
inc(); inc();         // inc 在模块内部 count++
console.log(count);   // 2 ← 跟着变了!
count = 5;            // ❌ TS2632: Cannot assign to 'count' because it is an import(只读)
```
对照 Python——`from m import x` 是**快照**,不跟着变:
```python
from counter import count   # 绑定当时的值 0
inc(); inc()
print(count)                # 还是 0!想看更新要 import counter 再读 counter.count
```
JS 的 `import { count }` 行为更接近 Python 的 `import counter; counter.count`(永远最新),尽管写法像 `from ... import`。

**② 模块只求值一次(单例缓存)**

无论被多少处 import,模块体**只执行一次**,结果缓存复用。实测 `shared.ts` 被 3 处 import,顶层 `console.log` 只打印一次,各处拿到**同一对象**。这点**和 Python 相同**(Python 靠 `sys.modules`)。含义:模块顶层的 `const config = {...}` 天然是**单例**。

**③ 静态 import vs 动态 import()**

```typescript
import { z } from "zod/v4";              // 静态:顶层、提升、编译期确定依赖
const m = await import("./greeting");    // 动态:运行时按需,返回 Promise
m.default("李四");                        // 默认导出挂在 .default
```
| | JS | Python |
|---|-----|--------|
| 静态 | `import {...} from '...'` | `import x` |
| 动态 | `await import('...')` → **Promise** | `importlib.import_module('x')` |

> 重依赖(OpenTelemetry/gRPC)用"懒动态 `import()`":平时不加载,用到时才 `await import(...)`,省启动时间。返回 Promise,所以要 `await`(呼应第四部分异步)。

### 22.5 一个 import 到底执行了什么(三阶段)

**一句话:`import` 会让目标模块的整个顶层代码运行一次(不只你取的那部分)。"导入一个东西" = "运行一个文件"。**

ESM 加载分三阶段,只有第三步执行代码:
```
①构造/解析            ②实例化/链接                ③求值
找文件→解析→读出      给每个 export 分配「盒子」,   按依赖顺序(最深先)运行
import,递归建依赖图。 把 import 连到对应盒子上。     每个模块顶层代码一次,填盒子。
⛔ 不执行代码          ⛔ 不执行,但名字/盒子已存在    ✅ 这一步才执行
```
- ①②解释了:**import 被提升**(解析期就摸清所有 import)、**live binding**(链接期就建好连线,连的是盒子不是值)。
- ③才执行模块体,**整份文件从上到下跑一遍**。

> **Python 对照**:Python 没显式三阶段,但核心一样——`import m` 时把 `m.py` 整个跑一遍并缓存。

实测三条:
- **import 被提升 + 整模块都跑**:`console.log` 物理上写在 import 之前,被依赖模块仍先跑,且其整个文件体(非仅取的绑定)都执行。
- **依赖先于使用者**(深度优先/后序):`main→a→b` 链,执行序为 `b→a→main`。
- **纯副作用 import**:`import "./setup"`(无 `{ }`)只为触发 setup.ts 运行(注册插件/打补丁常用)。

实务结论:模块顶层别放重计算/意外副作用;只跑一次(缓存);import 位置不影响顺序;依赖先跑;**tree-shaking 坑**——打包时 `import { x }` 但 x 没用且模块判定无副作用,可能被整个删掉(`loud.ts` 那句没打印就是这个),但 `import "./x"` 纯副作用形式保留。

**循环 import 翻车**(为什么要懂三阶段):两模块互相 import 并在**顶层**读对方绑定:
```typescript
// circB.ts 顶层读 circA 的 aVal →
// ReferenceError: Cannot access 'aVal' before initialization
```
因为实例化阶段 `aVal` 盒子已建好(不报"未定义"),但求值阶段还没轮到 A 给它填值(TDZ)。**修复:把访问推迟到函数里**,等都初始化完再调用。Python 同类问题(部分初始化模块),解药相同。

### 22.6 小结

| 维度 | 结论 |
|------|------|
| 几套系统 | **ESM**(`import`/`export`,本项目)+ **CommonJS**(`require`,旧/条件加载) |
| 默认导出 | Python 无此概念;本项目多用命名导出 |
| 相对路径 | 必须带 `./`,且 `.ts` 里写 `.js` |
| **一个 import 执行什么** | 运行目标模块**整个文件体一次**;三阶段加载(解析→链接→求值) |
| **live binding** | import 是实时只读视图,非快照(↔ Python `from import` 是快照) |
| 缓存 | 模块只求值一次、单例(↔ 同 Python) |
| 动态 import | `await import()` 返回 Promise,用于懒加载 |
| 循环 import | 顶层互读会撞 TDZ;推迟到函数里访问 |

---

## 附录 A. Python ↔ JS 速查总表

```python
# Python                          // JavaScript
x = 10                            const x = 10;
print(x)                          console.log(x);
len(arr)                          arr.length
arr.append(1)                     arr.push(1);
f"hi {name}"                      `hi ${name}`
None                              null / undefined
True / False                      true / false
and / or / not                    && / || / !
def f(x): return x                const f = x => x;
[n*2 for n in arr]                arr.map(n => n*2)
[n for n in arr if n>0]           arr.filter(n => n > 0)
sum(arr)                          arr.reduce((a,b)=>a+b, 0)
d.get("k")                        obj.k  /  obj["k"]
for k,v in d.items():             for (const [k,v] of Object.entries(d))
isinstance(x, T)                  x instanceof T
type(x)                           typeof x
int("42") / str(42)               Number("42") / String(42)
repr(x)                           util.inspect(x)
json.dumps(x, indent=2)           JSON.stringify(x, null, 2)
class D(A): ...                   class D extends A { ... }
__init__ / self                   constructor / this
@property                         get / set 访问器
async def / await                 async function / await
asyncio.gather(...)               Promise.all([...])
# 相等比较                        用 ===(三等号),别用 ==
```

---

## 附录 B. 常见坑清单

1. **`==` 有坑,永远用 `===`**:`0 == ""` 是 `true`(会类型转换),`0 === ""` 是 `false`。
2. **truthy/falsy 与 Python 不同**:falsy = `false/0/""/null/undefined/NaN`。**空数组 `[]`、空对象 `{}` 都是 truthy**(Python 里空列表是 False,正相反!)。
3. **数字精度**:`0.1 + 0.2 === 0.3` 是 `false`;无独立整数类型(大整数用 `BigInt`)。
4. **`typeof null === "object"`**:历史 bug;判断数组用 `Array.isArray()` 而非 `typeof`(§4)。
5. **忘了 `await`**:`const u = fetch(...)` 拿到的是 Promise 而非数据,且不报错——头号 bug 来源。
6. **`await` 只能在 `async` 函数(或顶层模块)里用**(§12)。
7. **`async` 函数永远返回 Promise**:`return 42` 实际是 `Promise<42>`(§12)。
8. **CPU 密集任务会卡死全程序**:单线程,死循环/大计算会冻结事件循环、UI、定时器。重活丢给 Worker(§10.4)。
9. **`new Promise` 忘调 resolve/reject → 永久 pending**,await 挂起且不报错(§11.3 坑④)。
10. **`Object.defineProperty` 默认开关全 false**(与普通赋值相反,§7.2)。
11. **`Object.freeze` 是浅冻结**,嵌套对象内部仍可改(§7.4)。
12. **TS 类型标注用小写**(`number` 不是 `Number`,§5)。
13. **`var` 不要用**,默认 `const`,需改才 `let`。

---

*面向读者:Python 开发者 · 验证环境:Node/Bun REPL · 最后整理:2026-06-10*
