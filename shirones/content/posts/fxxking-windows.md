---
title: 巨硬巴马时光了
published: 2026-12-24
tags:
  - Windows
category: 技术
draft: false
---
##在最小限度内修复windows更新失败及其造成的后果
不知从什么时候起，我注意到我已经升级**26H2**设备的开机动画不是长条新样式而是几个点的老样式，打开设置一看，我靠怎么还能给我降级回25H2的
## 没时间解释了，现在站在你面前的是WU大人
掉更新就升级嘛，点进windows update后我惊喜地发现
**安装 `KB5132057（2026-11 预览更新，26200.10075）` 失败，错误: 0x800F0993**
这时候是11月23日
![Windows 更新错误截图](<屏幕截图 2026-12-24 101516.png>)

<!-- AI说是系统组件坏了，这下爽了，那开始修复吧 -->
### 1. 先按常规修

```powershell

sfc /scannow

DISM /Online /Cleanup-Image /RestoreHealth

```

第一次 `RestoreHealth` 跑了很久，结果：

```

错误: 0x800f0915

找不到修复来源，或无法修复组件存储。

```

CBS 日志给出关键信息：

```

CSI Payload Repaired: 0

Unrepairable content found: True

```

**能修的为 0，系统判定存在“无法修复”的组件。** 同时 `wuauserv`、`bits` 服务是停止状态。

### 2. 找到真凶：KB5043080 卡在 Staged

直接翻检查点包的状态：

```powershell

$base = 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Component Based Servicing\Packages'

Get-ChildItem $base |

  Where-Object { $_.PSChildName -like '*RollupFix*' } |

  ForEach-Object {

    $s = (Get-ItemProperty $_.PSPath -Name CurrentState -EA SilentlyContinue).CurrentState

    "{0,-20} 0x{1:X}" -f $_.PSChildName, $s

  }

```

输出：

```

Package_for_RollupFix~31bf3856ad364e35~amd64~~26100.1742.1.10    0x40

```

`0x40` = **Staged**（已暂存，未完成安装），正常应该是 `0x70` = Installed。

这个包就是 **KB5043080**，2024 年 9 月发布的 **检查点累积更新（Checkpoint Cumulative Update）**。

再看看 CBS 日志里的报错链：

```

Exec: Processing complete.

  Package: Package_for_RollupFix~...~26100.1742.1.10

  Identifier: KB5043080

  [HRESULT = 0x800736b3 - ERROR_SXS_ASSEMBLY_NOT_FOUND]

```
### 3. 为什么 2024 年的包会拦着 2026 年的更新？

这是 **检查点累积更新** 机制：

- 微软从 Windows 11 24H2 开始引入“检查点”：先发一个包含完整变更的基线包，之后所有累积更新只包含相对它的增量。

- 25H2 实际上是 24H2 + 启用包，**底层组件版本号仍然全是 `26100.xxxx`**。看 CBS 日志里的 RollupFix 包，全是 `26100.` 前缀，没有一个 `26200.`——因为 `26200` 只是展示版本号。

- **KB5043080（26100.1742）是后续所有更新的永久地基。** 它一旦装不上，后面的更新全部无解。

为什么会装不上？缺了 `10.0.26100.1` 的原始 manifest —— **很可能之前执行过 `DISM /Cleanup-Image /StartComponentCleanup /ResetBase`**，把回滚所需的旧版本组件全部删掉了。

### 4. 尝试 MSU 手动安装（失败）

下载 KB5043080 和 KB5132057 两个 MSU，放进 `C:\Packages`：

```cmd

DISM /Online /Add-Package /PackagePath:"C:\Packages"

```

结果：

```

KB5043080 → 0x80070228

KB5132057 → 0x800f081f

```

两个错误说明了两件事：

- **`0x80070228`**：包不适用于当前镜像（旧版本包装不到新版本系统上）

- **`0x800f081f`**：`CBS_E_SOURCE_MISSING`，Staging 阶段找不到源文件

  

MSU 方案到此为止，这时候我才意识到问题的严重性

### 5. 尝试 LocalSourcePath 修复源（失败）

参考社区案例，用 ISO 做本地修复源：

1. 解出 ISO 里的 `install.wim` 到 `C:\WinRepairSource`

2. 查索引：

```powershell

dism /Get-WimInfo /WimFile:C:\WinRepairSource\install.wim

```
3. 设置策略：

```powershell

$k = 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Servicing'

if (-not (Test-Path $k)) { New-Item -Path $k | Out-Null }

New-ItemProperty -Path $k -Name LocalSourcePath -PropertyType ExpandString `

  -Value 'wim:C:\WinRepairSource\install.wim:1' -Force

```

但翻 CBS 日志，**搜索不到任何读取 LocalSourcePath 的记录**。原因：这个策略对应的组策略是「**指定可选组件安装和组件修复的设置**」，只对 `DISM /Add-Capability`、`/Enable-Feature` 这类**可选组件**有效，**不管累积更新的 Staging**。

好了好了这下好了，7 GB 的 ISO 白下了

### 6. 等 12 月正式更新（失败）


12 月正式累积更新 `KB5135566（26200.10248）` 发布后，结果一模一样：

```

0x800736B3  ERROR_SXS_ASSEMBLY_NOT_FOUND

KB5043080 CurrentState = 0x40  （纹丝不动）

```

**“等正式版”这条路也堵死了。**
### 7. 就地升级（第一次也失败）


理论：用 ISO 跑就地升级，重建整个组件存储，自然能绕过卡死的包。

找镜像的过程一言难尽：

- 微软官网 **25H2 ISO 已经下架**，最后版本是 `26200.6584`，低于当前系统 `9818`，不能降级

- UUP dump 生成了 25H2 的 ISO，但转换脚本在集成 LCU 时失败（`Dism.exe failed adding LCU update`），只产出 `26100.1` 的基础镜像

- 下载过一个 26H2 的 `ChinaOnly` ISO，但 SKU 是 `ProfessionalCountrySpecific`，和系统的 `Professional` 不匹配，setup 不给保留应用

  

最后从 **微软官网下载 26H2 多版本 ISO**（`26300.9457`，索引 4 = `Professional`，版本略低于官网稍后推送的 `10248`，但满足 >= 9818）。

用这个 ISO 跑就地升级，在 **Safe OS 阶段** 失败：

```

Failed to add package Add [2] package

C:\$WINDOWS.~BT\DUImageSandbox\metadata\Windows11.0-KB5043080-x64

to C:\$WINDOWS.~BT\NewOS. Error: 0x80070057

  

ExecuteOperations: Failed execution phase Safe OS. Error: 0x80070057

```

`0x80070057` = `E_INVALIDARG`。

**关键点**：setup 在 GUI 里选“不是现在”并**不会**关闭 Dynamic Update，它照样会从 Windows Update 下载 `KB5043080`，然后尝试把它集成进新系统镜像——然后卡在同一个包上。

而且日志里还有：

```

DUSetup: Error on downloading SetupDU Payload: [0x80072EFE]

SqliteInvCache::CreateTable, Schema mismatch [0x80004005]

```

网络中断、兼容性数据库 schema 不匹配，说明系统的更新兼容性组件也不健康了。

### 8. 最终解法：断网 + 禁用 Dynamic Update

**核心思路**：让 setup 拿不到 KB5043080，只能用 ISO 里的内容。

命令行：

```cmd

E:\setup.exe /Auto Upgrade /DynamicUpdate Disabled /Compat IgnoreWarning /ShowOOBE None

```

（`E:` 是挂载 ISO 后的盘符）

或者简单粗暴——**先断网**，再双击 `setup.exe`，第一页选「不是现在」，后续选「保留个人文件和应用」。

26H2 镜像是完整自洽的，不需要额外补丁。这次的升级成功，系统到了 `26300.9457`。
**nb老子终于回到26H2了，这下总一切正常了吧**
## 还有第二关
我发现26H2还是不能更安装12月更新
