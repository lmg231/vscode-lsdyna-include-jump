# LS-DYNA Include Navigator

LS-DYNA 主文件中 `*INCLUDE` 与 `*INCLUDE_TRANSFORM` 子文件的快速跳转与定位插件。

## 功能

### 支持的关键字

- `*INCLUDE`
- `*INCLUDE_TRANSFORM`

对于上述关键字下的第一个文件名数据行，插件提供以下功能；`*INCLUDE_TRANSFORM` 后续的变换参数行不会被识别为文件引用。

### 悬停提示

鼠标悬停在子文件名行，显示解析后的完整路径。

若同名文件存在于多个搜索路径，会列出所有匹配项，并以 ✅ 标出实际优先加载的第一个文件。

### 跳转到文件

- **Ctrl + 左键点击** 文件名 → 在编辑器中打开子文件
- **F12**（转到定义）→ 同上

无常驻下划线标记，仅在按住 Ctrl 时显示跳转提示。

### 在资源管理器中显示

右键菜单 → **在资源管理器中显示**

- 光标在子文件名行：打开 Windows 资源管理器并定位到对应子文件；
- 光标在其他位置：定位到当前正在编辑的文件。

## 路径解析规则

按以下顺序搜索子文件：

1. 主文件所在目录；
2. 文件内 `*INCLUDE_PATH` 指定的路径；
3. 文件内 `*INCLUDE_PATH_RELATIVE` 指定的相对路径。

## 支持的文件类型

`.k` `.key` `.inc` `.dyn`

---

作者：李梦光 <lmg231@163.com>

图标作者：Kiranshastry — [Flaticon](https://www.flaticon.com)
