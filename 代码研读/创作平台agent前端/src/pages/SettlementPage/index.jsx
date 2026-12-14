import React, { useMemo, useState } from 'react'
import { AssistantHelpIcon, useAgent, useAgentScene } from '../../features/creator-agent'
import '../RevenueDataPage/RevenueDataPage.css'
import './SettlementPage.css'

const billRows = [
  { period: '2026年07月', type: '流量分成', albums: 1, total: '¥0.01', unavailable: '¥0.01', withdrawn: '¥0.00', pending: '¥0.00' },
  { period: '2026年06月', type: '流量分成', albums: 2, total: '¥0.03', unavailable: '¥0.03', withdrawn: '¥0.00', pending: '¥0.00' },
  { period: '2026年05月', type: '流量分成', albums: 1, total: '¥0.05', unavailable: '¥0.05', withdrawn: '¥0.00', pending: '¥0.00' },
  { period: '2026年04月', type: '流量分成', albums: 3, total: '¥0.06', unavailable: '¥0.06', withdrawn: '¥0.00', pending: '¥0.00' },
]

const activityBillRows = [
  // 同一账期仅有一条催更激励收益，但可包含多条挑战赛活动收益
  { period: '2026年07月', type: '活动收益', project: '催更激励收益', albums: 4, total: '¥8.60', unavailable: '¥0.00', withdrawn: '¥5.00', pending: '¥3.60' },
  { period: '2026年07月', type: '活动收益', project: '挑战赛一期', albums: 2, total: '¥18.60', unavailable: '¥0.00', withdrawn: '¥12.00', pending: '¥6.60' },
  { period: '2026年07月', type: '活动收益', project: '挑战赛二期', albums: 3, total: '¥25.40', unavailable: '¥2.40', withdrawn: '¥18.00', pending: '¥5.00' },
  { period: '2026年07月', type: '活动收益', project: '挑战赛三期', albums: 1, total: '¥9.80', unavailable: '¥0.00', withdrawn: '¥9.80', pending: '¥0.00' },
  { period: '2026年06月', type: '活动收益', project: '催更激励收益', albums: 3, total: '¥6.20', unavailable: '¥0.00', withdrawn: '¥6.20', pending: '¥0.00' },
  { period: '2026年06月', type: '活动收益', project: '挑战赛四期', albums: 2, total: '¥14.20', unavailable: '¥1.20', withdrawn: '¥8.00', pending: '¥5.00' },
]

const withdrawRows = [
  { time: '2026-08-26 15:32:18', type: '活动收益', amount: '¥128.00', albums: 5, periods: 1, status: '已到账', order: 'HL2026082615320186' },
  { time: '2026-08-18 10:16:42', type: '流量分成', amount: '¥86.50', albums: 3, periods: 1, status: '处理中', order: 'HL2026081810164212' },
  { time: '2026-08-09 21:08:06', type: '活动收益', amount: '¥52.30', albums: 2, periods: 1, status: '已到账', order: 'HL2026080921080648' },
  { time: '2026-07-28 09:45:31', type: '会员分账', amount: '¥36.20', albums: 2, periods: 1, status: '提现失败', order: 'HL2026072809453179' },
]

function SettlementPage() {
  const { send, setOpen } = useAgent()
  const [billType, setBillType] = useState('全部收益')
  const [recordType, setRecordType] = useState('全部收益')
  const [recordRange, setRecordRange] = useState('近30天')
  const [detailBill, setDetailBill] = useState(null)
  const [detailRecord, setDetailRecord] = useState(null)

  useAgentScene({
    key: 'settlement',
    profile: 'settlement',
    displayName: '结算管理',
    greeting: '您可以向我提问结算相关的知识问题',
    placeholder: '问问提现规则、到账时间、为什么不能提现…',
    quickQuestions: ['提现有什么门槛？', '为什么现在不能提现？', '提现多久到账？'],
    pageActions: [
      {
        label: '到账规则',
        prompt: '请告诉我提现到账的一般时效和影响因素。如果我已经提了但还没到账该怎么办？',
      },
    ],
    handoff: {
      label: '金额争议转人工',
      prompt: '我对结算金额或提现状态有争议。请告诉我转人工核查需要带哪些信息（提现单号、账期等）和怎么联系。',
    },
    getContext: () => ({
      totalRevenue: '¥0.15',
      withdrawableRevenue: '¥0',
      withdrawRecordCount: withdrawRows.length,
    }),
  })

  const askWithIntent = (intent) => {
    setOpen(true)
    if (intent === 'withdraw') {
      send('我刚点了“立即提现”。请基于当前待提现金额告诉我现在能不能提现，以及为什么。')
    } else {
      send('请按当前结算状态给我讲讲结算规则、提现条件和到账时效。')
    }
  }

  const visibleBills = useMemo(() => {
    if (billType === '活动收益') return activityBillRows
    if (billType === '流量分成') return billRows
    return [...activityBillRows, ...billRows]
      .sort((a, b) => b.period.localeCompare(a.period, 'zh-CN'))
  }, [billType])

  const isActivityBill = billType === '活动收益'
  const isAllBill = billType === '全部收益'
  const showProjectColumn = isActivityBill || isAllBill

  const visibleRecords = useMemo(() => {
    if (recordType === '全部收益') return withdrawRows
    return withdrawRows.filter((row) => row.type === recordType)
  }, [recordType])

  return (
    <div className="revenue-agent-layout">
      <div className="revenue-agent-main">
        <div className="revenue-page settlement-page">
          {/* 结算概览 */}
          <section className="revenue-card settlement-overview-card">
            <div className="settlement-title-row">
              <div>
                <h2>结算概览</h2>
                <div className="settlement-account-note">
                  <InfoIcon />
                  内容在腾讯视频产生的收益请前往
                  <button type="button">品牌代运营企业结算管理</button>
                </div>
              </div>
              <button className="settlement-rule-link" onClick={() => askWithIntent('rule')}>
                <FileIcon />
                结算说明
              </button>
            </div>

            <div className="settlement-summary">
              <div className="settlement-metric">
                <span>火龙累计收益 <AssistantHelpIcon prompt="火龙累计收益包含哪些收益来源？" /></span>
                <strong>¥0.15</strong>
              </div>
              <div className="settlement-divider"></div>
              <div className="settlement-metric settlement-withdrawable">
                <span>火龙待提现收益 <AssistantHelpIcon prompt="待提现收益的计算规则是什么？" /></span>
                <strong>¥0</strong>
                <em><WarningIcon /> 有0.15元暂时无法提现</em>
              </div>
              <button className="settlement-withdraw-btn" onClick={() => askWithIntent('withdraw')}>立即提现</button>
            </div>
          </section>

          {/* 提现账单 */}
          <section className="revenue-card settlement-detail-card">
            <h2>提现账单</h2>
            <div className="settlement-filter-row">
              <label className="settlement-filter">
                <span>账期</span>
                <button type="button" className="settlement-month-picker">
                  请选择账期 <CalendarIcon />
                </button>
              </label>
              <label className="settlement-filter">
                <span>收益类型</span>
                <select value={billType} onChange={(event) => setBillType(event.target.value)}>
                  <option>全部收益</option>
                  <option>流量分成</option>
                  <option>会员分账</option>
                  <option>活动收益</option>
                </select>
              </label>
            </div>

            <div className="mgmt-table-scroll" role="region" aria-label="账单明细" tabIndex={0}>
              <table className={`settlement-table settlement-bill-table ${isActivityBill ? 'settlement-activity-bill-table' : ''} ${isAllBill ? 'settlement-all-bill-table' : ''}`}>
                <thead>
                  <tr>
                    <th>账期</th>
                    <th>收益类型</th>
                    {!isActivityBill && <th>专辑数量</th>}
                    {showProjectColumn && <th>收益项目</th>}
                    <th>累计收益 <AssistantHelpIcon prompt="账期内累计产生的收益。" /></th>
                    <th>不可提现收益 <AssistantHelpIcon prompt="尚未达到提现条件的收益。" /></th>
                    <th>已提现收益 <AssistantHelpIcon prompt="已经完成提现的收益。" /></th>
                    <th>待提现收益 <AssistantHelpIcon prompt="当前可申请提现的收益。" /></th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleBills.map((row) => (
                    <tr key={`${row.period}-${row.type}-${row.project || 'default'}`}>
                      <td>{row.period}</td>
                      <td>{row.type}</td>
                      {!isActivityBill && <td>{row.albums}</td>}
                      {showProjectColumn && <td>{row.project || '——'}</td>}
                      <td>{row.total}</td>
                      <td>{row.unavailable}</td>
                      <td>{row.withdrawn}</td>
                      <td>{row.pending}</td>
                      <td><button type="button" className="settlement-detail-link" onClick={() => setDetailBill(row)}>查看明细</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="settlement-pagination">
              <button disabled>上一页</button>
              <button className="active">1</button>
              <button>2</button>
              <button>3</button>
              <button>下一页</button>
            </div>
          </section>

          {/* 提现记录 */}
          <section className="revenue-card settlement-record-card">
            <h2>提现记录</h2>
            <div className="settlement-filter-row">
              <label className="settlement-filter">
                <span>分类</span>
                <select value={recordType} onChange={(event) => setRecordType(event.target.value)}>
                  <option>全部收益</option>
                  <option>流量分成</option>
                  <option>会员分账</option>
                  <option>活动收益</option>
                </select>
              </label>
              <div className="settlement-date-filter">
                <span>时间</span>
                {['近7天', '近30天'].map((range) => (
                  <button
                    type="button"
                    key={range}
                    className={recordRange === range ? 'active' : ''}
                    onClick={() => setRecordRange(range)}
                  >
                    {range}
                  </button>
                ))}
                <button type="button" className="date-range">2026.08.10 － 2026.09.09 <CalendarIcon /></button>
              </div>
            </div>

            <div className="mgmt-table-scroll" role="region" aria-label="提现记录" tabIndex={0}>
              <table className="settlement-table settlement-record-table">
                <thead>
                  <tr>
                    <th>提现时间</th>
                    <th>提现金额</th>
                    <th>专辑数量</th>
                    <th>状态</th>
                    <th>结算单号</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRecords.map((row) => (
                    <tr key={row.order}>
                      <td>{row.time}</td>
                      <td><strong>{row.amount}</strong></td>
                      <td>{row.albums}</td>
                      <td><span className={`settlement-status settlement-status-${statusTone(row.status)}`}>{row.status}</span></td>
                      <td className="settlement-order">{row.order}</td>
                      <td>
                        <button type="button" className="settlement-detail-link" onClick={() => setDetailRecord(row)}>
                          查看详情
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="settlement-pagination">
              <button disabled>上一页</button>
              <button className="active">1</button>
              <button>下一页</button>
            </div>
          </section>
        </div>
      </div>

      {detailBill && (
        <BillDetailModal bill={detailBill} onClose={() => setDetailBill(null)} />
      )}
      {detailRecord && (
        <WithdrawDetailModal record={detailRecord} onClose={() => setDetailRecord(null)} />
      )}
    </div>
  )
}

function WithdrawDetailModal({ record, onClose }) {
  const period = record.time.replace(/^(\d{4})-(\d{2}).*$/, '$1年$2月')
  const albumNames = [
    '元婴期大佬重返地球去上学',
    '人前不熟，人后上瘾',
    '闪婚后，傅总他失忆了',
    '我在修仙世界当学霸',
    '重生之我在都市当神医',
  ]
  const totalInCents = Math.round(Number(record.amount.replace(/[¥,]/g, '')) * 100)
  const amountPerAlbum = Math.floor(totalInCents / record.albums)
  const detailRows = albumNames.slice(0, record.albums).map((name, index) => {
    const amountInCents = index === record.albums - 1
      ? totalInCents - amountPerAlbum * (record.albums - 1)
      : amountPerAlbum

    return {
      name,
      period,
      amount: `¥${(amountInCents / 100).toFixed(2)}`,
    }
  })

  return (
    <div className="bill-detail-mask" onClick={onClose}>
      <div className="bill-detail-modal withdraw-detail-modal" onClick={(event) => event.stopPropagation()}>
        <button type="button" className="bill-detail-close" onClick={onClose}>×</button>
        <h2>{period} 提现明细</h2>

        <div className="withdraw-detail-summary">
          <SummaryItem label="涵盖账期数" value={`${record.periods}个`} />
          <SummaryItem label="涵盖专辑数" value={`${record.albums}个`} />
          <SummaryItem label="本次提现收益" value={record.amount} />
        </div>

        <div className="withdraw-detail-toolbar">
          <label className="withdraw-period-filter">
            <span>筛选账期</span>
            <select defaultValue="全部账期">
              <option>全部账期</option>
              <option>{period}</option>
            </select>
          </label>
          <button type="button" className="withdraw-export-btn">
            <DownloadIcon />
            导出明细
          </button>
        </div>

        <table className="withdraw-detail-table">
          <thead>
            <tr>
              <th>专辑名称</th>
              <th>本次提现收益</th>
            </tr>
          </thead>
          <tbody>
            {detailRows.map((row) => (
              <tr key={row.name}>
                <td>
                  <strong>{row.name}</strong>
                  <span>账期：{row.period}</span>
                </td>
                <td>{row.amount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function BillDetailModal({ bill, onClose }) {
  const isActivity = bill.type === '活动收益'
  // 仅催更激励收益展示「激励档位」，挑战赛不展示
  const isUrgeActivity = isActivity && bill.project === '催更激励收益'

  const activityAlbumRows = isUrgeActivity
    ? [
        { name: '元婴期大佬重返地球去上学', incentiveTier: '第1档', amount: '¥3.60', status: '待提现' },
        { name: '人前不熟，人后上瘾', incentiveTier: '第2档', amount: '¥2.80', status: '待提现' },
        { name: '闪婚后，傅总他失忆了', incentiveTier: '第3档', amount: '¥1.40', status: '待提现' },
        { name: '我在修仙世界当学霸', incentiveTier: '第4档', amount: '¥0.80', status: '待提现' },
      ]
    : [
        { name: '元婴期大佬重返地球去上学', amount: '¥4.40', status: '待提现' },
        { name: '人前不熟，人后上瘾', amount: '¥3.10', status: '待提现' },
        { name: '闪婚后，傅总他失忆了', amount: '¥2.40', status: '待提现' },
      ]

  const rows = [
    { name: '豪门月嫂她藏了马甲', amount: '¥0.01', status: '不可提现' },
    { name: '侯门庶女她装疯十三年', amount: '¥0.01', status: '不可提现' },
    { name: '重生之我在都市当神医', amount: '¥0.04', status: '待提现' },
  ]

  return (
    <div className="bill-detail-mask" onClick={onClose}>
      <div className="bill-detail-modal" onClick={(event) => event.stopPropagation()}>
        <button type="button" className="bill-detail-close" onClick={onClose}>×</button>
        <h2>{isActivity ? `${bill.period} ${bill.project}明细` : `${bill.period} 账期明细`}</h2>

        <div className="bill-detail-summary">
          <SummaryItem label="账期" value={bill.period} />
          <SummaryItem label="涵盖专辑数" value={`${bill.albums}个`} />
          <SummaryItem label="累计收益" value={bill.total} />
          <SummaryItem label="不可提现收益" value={bill.unavailable} />
          <SummaryItem label="已提现收益" value={bill.withdrawn} />
          <SummaryItem label="待提现收益" value={bill.pending} />
        </div>

        <div className="bill-detail-title-row">
          <div className="bill-detail-title-group">
            <h3>专辑明细</h3>
          </div>
          <button type="button" className="bill-export-btn">
            导出明细
            <DownloadIcon />
          </button>
        </div>

        <div className="bill-detail-table-scroll">
          <table className={`bill-detail-table ${isUrgeActivity ? 'bill-detail-urge-table' : ''}`}>
            <thead>
              <tr>
                <th>专辑名称</th>
                {isUrgeActivity && <th>激励档位</th>}
                <th>{isActivity ? '活动收益' : '账期内收益'}</th>
                <th>状态</th>
              </tr>
            </thead>
            <tbody>
              {(isActivity ? activityAlbumRows : rows).map((row) => (
                <tr key={`${row.name}-${row.incentiveTier || 'none'}`}>
                  <td>{row.name}</td>
                  {isUrgeActivity && (
                    <td>
                      <span className="bill-incentive-tier">{row.incentiveTier}</span>
                    </td>
                  )}
                  <td>{row.amount}</td>
                  <td>
                    <span className={`bill-detail-status ${row.status === '不可提现' ? 'unavailable' : 'pending'}`}>
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="settlement-pagination bill-detail-pagination">
          <button disabled>上一页</button>
          <button className="active">1</button>
          <button disabled>下一页</button>
        </div>
      </div>
    </div>
  )
}

function SummaryItem({ label, value }) {
  return (
    <div className="bill-summary-item">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}

function DownloadIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M7 2V9M7 9L4.5 6.5M7 9L9.5 6.5M2.5 10.5V12H11.5V10.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function statusTone(status) {
  if (status === '已到账') return 'success'
  if (status === '提现失败') return 'danger'
  return 'pending'
}

function InfoIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.1" />
      <path d="M7 6.2V10" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
      <circle cx="7" cy="4" r=".7" fill="currentColor" />
    </svg>
  )
}

function WarningIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <circle cx="7" cy="7" r="5.3" stroke="currentColor" strokeWidth="1.1" />
      <path d="M7 3.8V7.3" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
      <circle cx="7" cy="9.7" r=".65" fill="currentColor" />
    </svg>
  )
}

function FileIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M3 1.8H8.5L11 4.3V12.2H3V1.8Z" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" />
      <path d="M8.5 1.8V4.3H11M5 7H9M5 9.2H9" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  )
}

function CalendarIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <rect x="2" y="3" width="10" height="9" rx="1.3" stroke="currentColor" strokeWidth="1.1" />
      <path d="M4.5 1.8V4.2M9.5 1.8V4.2M2 5.5H12" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  )
}

export default SettlementPage
