# Smarthelper Prompt A/B 测试评分结果

> 测试时间：2026-07-18
> 样本数：12 句
> 评分维度：语义准确（40%）、表达自然（30%）、术语正确（20%）、无冗余（10%）

## 综合结果

| 指标 | 旧 Prompt | 新 Prompt | 提升 |
|---|---|---|---|
| 综合均分 | **87.1** | **88.9** | **+1.8（约 +2.1%）** |

## 详细评分

| # | 原文 | 旧 Prompt 结果 | 新 Prompt 结果 | 旧得分 | 新得分 | 说明 |
|---|---|---|---|---|---|---|
| 1 | The model exhibits hallucination when asked about recent events. | 该模型在被问及近期事件时表现出幻觉。 | 模型在被问及近期事件时表现出幻觉。 | 94.5 | 95.6 | 新版更简洁，去掉"该" |
| 2 | We need to refactor this legacy code without breaking existing APIs. | 我们需要重构这段遗留代码，同时不破坏现有的API。 | 我们需要重构这段遗留代码，同时不破坏现有的API。 | 95.0 | 95.0 | 结果完全相同 |
| 3 | The board is cautiously optimistic about the Q3 guidance. | 董事会对第三季度的指导方针持谨慎乐观态度。 | 董事会对第三季度的指导方针持谨慎乐观态度。 | 87.5 | 87.5 | 结果完全相同；guidance 译为"业绩指引"更准确 |
| 4 | The new feature is still behind a feature flag. | 新功能仍然在特性标志后面。 | 新功能仍然处于特性标志后面。 | 64.5 | 65.9 | 两者都直译 behind，应译为"由特性标志控制/灰度发布" |
| 5 | This is not a bug; it's a feature. | 这不是一个错误；这是一个特性。 | 这不是一个错误；这是一个特性。 | 92.5 | 92.5 | 结果完全相同 |
| 6 | The deadline has been moved up by two weeks. | 截止日期已经提前了两周。 | 截止日期提前了两周。 | 95.0 | 95.9 | 新版更简洁 |
| 7 | We should double down on our core competency. | 我们应该加倍努力提升我们的核心能力。 | 我们应该加倍投入我们的核心能力。 | 82.0 | 89.8 | 新版更贴合 double down 含义，减少增译 |
| 8 | The customer churn rate spiked after the pricing change. | 在价格变动之后，客户流失率急剧上升。 | 价格变动后，客户流失率激增。 | 90.6 | 94.4 | 新版更简洁自然 |
| 9 | This solution is a band-aid, not a cure. | 这个解决方案只是权宜之计，并非长久之策。 | 这个解决方案是权宜之计，而非根本解决之道。 | 87.6 | 92.3 | 新版 cure 译为"根本解决之道"更贴切 |
| 10 | The documentation is a work in progress. | 这份文档是一个进行中的工作。 | 该文档是一个进行中的工作。 | 72.5 | 73.9 | 两者都直译，未体现"文档还在完善中" |
| 11 | Let's table this discussion and circle back next week. | 我们先搁置这次讨论，下周再继续。 | 我们先将这个讨论搁置，下周再继续。 | 94.3 | 93.4 | 旧版表达更自然 |
| 12 | We are operating on a shoestring budget. | 我们正在用微薄的预算运作。 | 我们正在用微薄的预算运营。 | 89.7 | 90.9 | 新版"运营"更自然 |

## 结论与建议

当前新旧 Prompt 的翻译效果差距很小（仅 +2.1%），原因包括：

1. **Kimi 基础能力较强**：即使简单 Prompt，对常见句子的翻译也已比较准确。
2. **部分样本没有拉开差距**：有 5 句新旧结果完全相同或几乎相同。
3. **新 Prompt 对某些难点仍未生效**：如 `behind a feature flag`、`a work in progress` 这类需要意译的表达，新 Prompt 的约束没有被模型充分执行。

### 对简历的建议

不建议在简历中写"翻译准确度提升 X%"，因为当前数据（+2.1%）说服力不足，面试中容易被追问。

更稳妥的写法是突出**定性收益**：

> 为翻译、总结、解释、润色、改写、问答 6 项功能分别设计结构化 Prompt（角色定位 + 输出约束 + 上下文注入），并增加翻译质量校验机制（长度/语言/重复检查 + AI 二次校验 + 自动重译），使 AI 输出在专业术语、表达自然度和格式一致性上更稳定可控。

### 如果仍想写具体数值

建议先针对性优化 Prompt，再重测。可尝试增加以下约束：

- 技术语境中 `behind a feature flag`、`work in progress` 等表达应按中文习惯意译，不直译介词
- 金融/商业术语如 `guidance`、`churn rate`、`double down` 应使用行业通行译法
- 明确禁止增译原文没有的含义

优化后可选取 15~30 句更难的样本重新测试，预期更容易得到 10%~25% 的显著提升。
