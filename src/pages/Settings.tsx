import { useState, useMemo } from 'react';
import {
  Card,
  Typography,
  Tabs,
  Table,
  Button,
  Input,
  InputNumber,
  Space,
  Alert,
  message,
  Row,
  Col,
  Form,
  Drawer,
  Select,
  Tag,
  Divider,
  DatePicker,
} from 'antd';
import {
  PlusOutlined,
  DeleteOutlined,
  ReloadOutlined,
  SaveOutlined,
  EditOutlined,
  EyeOutlined,
  ExportOutlined,
  SearchOutlined,
  SettingOutlined,
  PercentageOutlined,
  BankOutlined,
  FileTextOutlined,
  HistoryOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import type { Dayjs } from 'dayjs';

const { Title, Paragraph, Text } = Typography;
const { RangePicker } = DatePicker;

const PRIMARY = '#1e3a5f';

// ==== 个税税率 ====
interface TaxRateRow {
  key: string;
  level: number;
  minIncome: number;
  maxIncome: number | null;
  rate: number;
  quickDeduction: number;
}

const DEFAULT_TAX_RATES: TaxRateRow[] = [
  { key: 't1', level: 1, minIncome: 0, maxIncome: 36000, rate: 3, quickDeduction: 0 },
  { key: 't2', level: 2, minIncome: 36000, maxIncome: 144000, rate: 10, quickDeduction: 2520 },
  { key: 't3', level: 3, minIncome: 144000, maxIncome: 300000, rate: 20, quickDeduction: 16920 },
  { key: 't4', level: 4, minIncome: 300000, maxIncome: 420000, rate: 25, quickDeduction: 31920 },
  { key: 't5', level: 5, minIncome: 420000, maxIncome: 660000, rate: 30, quickDeduction: 52920 },
  { key: 't6', level: 6, minIncome: 660000, maxIncome: 960000, rate: 35, quickDeduction: 85920 },
  { key: 't7', level: 7, minIncome: 960000, maxIncome: null, rate: 45, quickDeduction: 181920 },
];

// ==== 社保公积金 ====
interface SocialConfig {
  pensionPersonalRate: number;
  pensionCompanyRate: number;
  medicalPersonalRate: number;
  medicalCompanyRate: number;
  unemploymentPersonalRate: number;
  unemploymentCompanyRate: number;
  injuryCompanyRate: number;
  maternityCompanyRate: number;
  housingFundPersonalRate: number;
  housingFundCompanyRate: number;
  socialBaseMin: number;
  socialBaseMax: number;
  housingFundBaseMin: number;
  housingFundBaseMax: number;
}

const DEFAULT_SOCIAL: SocialConfig = {
  pensionPersonalRate: 8,
  pensionCompanyRate: 16,
  medicalPersonalRate: 2,
  medicalCompanyRate: 9.5,
  unemploymentPersonalRate: 0.5,
  unemploymentCompanyRate: 0.5,
  injuryCompanyRate: 0.16,
  maternityCompanyRate: 0,
  housingFundPersonalRate: 7,
  housingFundCompanyRate: 7,
  socialBaseMin: 7310,
  socialBaseMax: 36549,
  housingFundBaseMin: 2690,
  housingFundBaseMax: 36549,
};

// ==== 银行模板 ====
interface BankTemplateRow {
  key: string;
  id: string;
  bankCode: string;
  bankName: string;
  shortName: string;
  fileFormat: 'txt' | 'csv' | 'excel';
  encoding: 'utf-8' | 'gbk';
  separator: string;
  headerFormat: string;
  fieldMapping: Record<string, string>;
  color: string;
}

const DEFAULT_BANK_TEMPLATES: BankTemplateRow[] = [
  {
    key: 'b1', id: 'BANK_001', bankCode: 'ICBC', bankName: '中国工商银行', shortName: '工商银行',
    fileFormat: 'txt', encoding: 'gbk', separator: ',',
    headerFormat: '工商银行代发工资{date}|{count}|{total}',
    fieldMapping: { employeeNo: '企业编号', name: '姓名', bankCard: '账号', amount: '金额', remark: '备注' },
    color: '#C8161D',
  },
  {
    key: 'b2', id: 'BANK_002', bankCode: 'CCB', bankName: '中国建设银行', shortName: '建设银行',
    fileFormat: 'excel', encoding: 'utf-8', separator: ',',
    headerFormat: '',
    fieldMapping: { employeeNo: '工号', name: '客户名称', bankCard: '账号', amount: '交易金额', remark: '摘要' },
    color: '#004B97',
  },
  {
    key: 'b3', id: 'BANK_003', bankCode: 'CMB', bankName: '招商银行', shortName: '招商银行',
    fileFormat: 'csv', encoding: 'utf-8', separator: ',',
    headerFormat: '招商银行代发业务清单',
    fieldMapping: { employeeNo: '企业流水号', name: '收款人户名', bankCard: '收款账号', amount: '交易金额(元)', remark: '用途说明' },
    color: '#C7000B',
  },
  {
    key: 'b4', id: 'BANK_004', bankCode: 'BOC', bankName: '中国银行', shortName: '中国银行',
    fileFormat: 'txt', encoding: 'gbk', separator: '|',
    headerFormat: '',
    fieldMapping: { employeeNo: '序号', name: '收款人名称', bankCard: '收款人账号', amount: '金额', remark: '附言' },
    color: '#C8102E',
  },
  {
    key: 'b5', id: 'BANK_005', bankCode: 'ABC', bankName: '中国农业银行', shortName: '农业银行',
    fileFormat: 'excel', encoding: 'gbk', separator: ',',
    headerFormat: '',
    fieldMapping: { employeeNo: '员工编号', name: '户名', bankCard: '卡号', amount: '付款金额', remark: '款项用途' },
    color: '#00A650',
  },
  {
    key: 'b6', id: 'BANK_006', bankCode: 'BOCOM', bankName: '交通银行', shortName: '交通银行',
    fileFormat: 'csv', encoding: 'utf-8', separator: ',',
    headerFormat: '',
    fieldMapping: { employeeNo: '内部编号', name: '收款人姓名', bankCard: '银行卡号', amount: '代发金额', remark: '工资月份' },
    color: '#00438B',
  },
];

// ==== 操作日志 ====
interface OpLogRow {
  key: string;
  time: string;
  operator: string;
  role: string;
  opType: string;
  content: string;
  ip: string;
}

const OP_TYPES = ['登录', '登出', '新增员工', '修改员工', '删除员工', '核算薪资', '审批薪资', '锁定批次', '生成代发', '下载文件', '修改配置', '导出数据'];
const ROLES = ['admin', 'hr', 'finance', 'manager', 'employee'];
const ROLE_LABELS: Record<string, string> = { admin: '管理员', hr: 'HR', finance: '财务', manager: '经理', employee: '员工' };
const OPERATORS = ['张敏(HR001)', '李静(FIN001)', '王磊(EMP001)', '系统管理员(ADMIN001)', '赵芳(HR002)', '陈强(FIN002)'];

function genOpLogs(n = 50): OpLogRow[] {
  const arr: OpLogRow[] = [];
  for (let i = 0; i < n; i++) {
    const t = dayjs('2026-06-17 18:00').subtract(i * Math.floor(Math.random() * 360 + 30), 'minute');
    const op = OPERATORS[Math.floor(Math.random() * OPERATORS.length)];
    const opType = OP_TYPES[Math.floor(Math.random() * OP_TYPES.length)];
    const role = ROLES[Math.floor(Math.random() * ROLES.length)];
    const ip = `192.168.${Math.floor(Math.random() * 10) + 1}.${Math.floor(Math.random() * 254) + 1}`;
    let content = '';
    switch (opType) {
      case '登录': content = '用户登录系统成功'; break;
      case '登出': content = '用户安全登出'; break;
      case '新增员工': content = `新增员工档案 EMP${String(1000 + i).padStart(4, '0')}`; break;
      case '修改员工': content = `修改员工信息 EMP${String(1000 + i).padStart(4, '0')}`; break;
      case '核算薪资': content = `核算 2026-0${(i % 6) + 1} 薪资批次`; break;
      case '审批薪资': content = `审批通过批次 BATCH${String(202606000 + i).slice(-6)}`; break;
      case '锁定批次': content = `锁定批次 BATCH${String(202606000 + i).slice(-6)}`; break;
      case '生成代发': content = `生成工商银行代发文件`; break;
      case '下载文件': content = `下载代发文件 ICBC_2026-06.txt`; break;
      case '修改配置': content = `修改社保公积金配置参数`; break;
      case '导出数据': content = `导出员工花名册 Excel`; break;
      default: content = `${opType}操作`;
    }
    arr.push({
      key: `l-${i}`,
      time: t.format('YYYY-MM-DD HH:mm:ss'),
      operator: op,
      role,
      opType,
      content,
      ip,
    });
  }
  return arr;
}

export default function Settings() {
  const [activeTab, setActiveTab] = useState('tax');

  // ==== 税率状态 ====
  const [taxRates, setTaxRates] = useState<TaxRateRow[]>(DEFAULT_TAX_RATES);
  const [taxDirty, setTaxDirty] = useState(false);

  // ==== 社保状态 ====
  const [socialForm] = Form.useForm();
  const [socialSaved, setSocialSaved] = useState<null | 'success' | 'error'>(null);
  const [socialInitial] = useState<SocialConfig>(DEFAULT_SOCIAL);

  // ==== 银行模板状态 ====
  const [templates, setTemplates] = useState<BankTemplateRow[]>(DEFAULT_BANK_TEMPLATES);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingTpl, setEditingTpl] = useState<BankTemplateRow | null>(null);
  const [drawerForm] = Form.useForm();
  const [showPreview, setShowPreview] = useState(false);

  // ==== 操作日志状态 ====
  const [allLogs] = useState<OpLogRow[]>(() => genOpLogs(60));
  const [logFilter, setLogFilter] = useState<{ opType?: string; role?: string; operator?: string; range?: [Dayjs, Dayjs] | null }>({});

  const filteredLogs = useMemo(() => {
    return allLogs.filter((l) => {
      if (logFilter.opType && l.opType !== logFilter.opType) return false;
      if (logFilter.role && l.role !== logFilter.role) return false;
      if (logFilter.operator && !l.operator.includes(logFilter.operator)) return false;
      if (logFilter.range && logFilter.range[0] && logFilter.range[1]) {
        const t = dayjs(l.time);
        if (t.isBefore(logFilter.range[0], 'day') || t.isAfter(logFilter.range[1], 'day')) return false;
      }
      return true;
    });
  }, [allLogs, logFilter]);

  // ==== 税率逻辑 ====
  const updateTaxField = (key: string, field: keyof TaxRateRow, value: number | null) => {
    setTaxRates((rs) => rs.map((r) => (r.key === key ? { ...r, [field]: value } : r)));
    setTaxDirty(true);
  };
  const addTaxRow = () => {
    const last = taxRates[taxRates.length - 1];
    const newLevel = last ? last.level + 1 : 1;
    setTaxRates((rs) => [
      ...rs,
      {
        key: `t-${Date.now()}`,
        level: newLevel,
        minIncome: last?.maxIncome ?? 0,
        maxIncome: (last?.maxIncome ?? 0) + 300000,
        rate: 50,
        quickDeduction: (last?.quickDeduction ?? 0) + 100000,
      },
    ]);
    setTaxDirty(true);
  };
  const deleteTaxRow = (key: string) => {
    if (taxRates.length <= 1) {
      message.warning('至少保留一行税率');
      return;
    }
    setTaxRates((rs) => rs.filter((r) => r.key !== key).map((r, i) => ({ ...r, level: i + 1 })));
    setTaxDirty(true);
  };
  const resetTaxRates = () => {
    setTaxRates(DEFAULT_TAX_RATES);
    setTaxDirty(false);
    message.success('已重置为默认税率');
  };
  const saveTaxRates = () => {
    message.success(`已保存 ${taxRates.length} 级累进税率配置`);
    setTaxDirty(false);
  };

  const taxColumns: ColumnsType<TaxRateRow> = [
    {
      title: '级数',
      dataIndex: 'level',
      width: 80,
      render: (v) => <Tag color="#1e3a5f">第{v}级</Tag>,
    },
    {
      title: '全年应纳税所得额 下限(元)',
      dataIndex: 'minIncome',
      width: 220,
      render: (v: number, record) => (
        <InputNumber
          style={{ width: '100%' }}
          min={0}
          value={v}
          formatter={(num) => `¥ ${num}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
          parser={(str) => Number(str?.replace(/[¥\s,]/g, '') || 0)}
          onChange={(val) => updateTaxField(record.key, 'minIncome', Number(val || 0))}
        />
      ),
    },
    {
      title: '全年应纳税所得额 上限(元)',
      dataIndex: 'maxIncome',
      width: 220,
      render: (v: number | null, record) => (
        record.level === taxRates.length ? (
          <Input disabled placeholder="∞ (无限额)" className="!bg-neutral-50" />
        ) : (
          <InputNumber
            style={{ width: '100%' }}
            min={0}
            value={v ?? undefined}
            formatter={(num) => `¥ ${num}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
            parser={(str) => Number(str?.replace(/[¥\s,]/g, '') || 0)}
            onChange={(val) => updateTaxField(record.key, 'maxIncome', val === null ? null : Number(val || 0))}
          />
        )
      ),
    },
    {
      title: '税率(%)',
      dataIndex: 'rate',
      width: 160,
      render: (v: number, record) => (
        <InputNumber
          style={{ width: '100%' }}
          min={0}
          max={100}
          step={0.5}
          precision={2}
          value={v}
          addonAfter={<PercentageOutlined />}
          onChange={(val) => updateTaxField(record.key, 'rate', Number(val || 0))}
        />
      ),
    },
    {
      title: '速算扣除数(元)',
      dataIndex: 'quickDeduction',
      width: 200,
      render: (v: number, record) => (
        <InputNumber
          style={{ width: '100%' }}
          min={0}
          value={v}
          formatter={(num) => `¥ ${num}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
          parser={(str) => Number(str?.replace(/[¥\s,]/g, '') || 0)}
          onChange={(val) => updateTaxField(record.key, 'quickDeduction', Number(val || 0))}
        />
      ),
    },
    {
      title: '操作',
      width: 100,
      fixed: 'right',
      render: (_, record) => (
        <Button type="text" danger icon={<DeleteOutlined />} onClick={() => deleteTaxRow(record.key)}>
          删除
        </Button>
      ),
    },
  ];

  // ==== 社保逻辑 ====
  const handleSocialSave = async () => {
    try {
      const values = await socialForm.validateFields();
      console.log('保存社保配置:', values);
      setSocialSaved('success');
      message.success('社保公积金配置已保存');
      setTimeout(() => setSocialSaved(null), 3500);
    } catch {
      setSocialSaved('error');
      message.error('保存失败，请检查输入');
    }
  };
  const handleSocialReset = () => {
    socialForm.setFieldsValue(socialInitial);
    message.info('已重置为默认配置');
  };

  // ==== 银行模板逻辑 ====
  const openEditDrawer = (tpl: BankTemplateRow) => {
    setEditingTpl(tpl);
    drawerForm.setFieldsValue({
      ...tpl,
      fieldEmployeeNo: tpl.fieldMapping.employeeNo,
      fieldName: tpl.fieldMapping.name,
      fieldBankCard: tpl.fieldMapping.bankCard,
      fieldAmount: tpl.fieldMapping.amount,
      fieldRemark: tpl.fieldMapping.remark,
    });
    setDrawerOpen(true);
    setShowPreview(false);
  };
  const closeDrawer = () => {
    setDrawerOpen(false);
    setEditingTpl(null);
    drawerForm.resetFields();
  };
  const saveTemplate = async () => {
    try {
      const v = await drawerForm.validateFields();
      if (!editingTpl) return;
      const updated: BankTemplateRow = {
        ...editingTpl,
        fileFormat: v.fileFormat,
        encoding: v.encoding,
        separator: v.separator,
        headerFormat: v.headerFormat,
        fieldMapping: {
          employeeNo: v.fieldEmployeeNo,
          name: v.fieldName,
          bankCard: v.fieldBankCard,
          amount: v.fieldAmount,
          remark: v.fieldRemark,
        },
      };
      setTemplates((ts) => ts.map((t) => (t.key === editingTpl.key ? updated : t)));
      message.success('银行模板已更新');
      setDrawerOpen(false);
    } catch {
      message.warning('请完善必填项');
    }
  };

  const tplColumns: ColumnsType<BankTemplateRow> = [
    {
      title: '银行',
      dataIndex: 'shortName',
      width: 140,
      render: (v, r) => (
        <Space>
          <span
            className="inline-block w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm font-bold"
            style={{ backgroundColor: r.color }}
          >
            {v.slice(0, 2)}
          </span>
          <div>
            <div className="font-medium">{v}</div>
            <div className="text-xs text-neutral-500">{r.bankCode}</div>
          </div>
        </Space>
      ),
    },
    { title: '银行全称', dataIndex: 'bankName', width: 180 },
    {
      title: '文件格式',
      dataIndex: 'fileFormat',
      width: 100,
      render: (v: string) => <Tag color="blue" className="!uppercase !mx-0">{v}</Tag>,
    },
    {
      title: '编码',
      dataIndex: 'encoding',
      width: 100,
      render: (v: string) => <Tag color="purple" className="!uppercase !mx-0">{v}</Tag>,
    },
    {
      title: '分隔符',
      dataIndex: 'separator',
      width: 90,
      render: (v) => <Text code>{v === ',' ? '逗号' : v === '|' ? '竖线' : v || '-'}</Text>,
    },
    {
      title: '字段数',
      width: 90,
      align: 'center',
      render: (_, r) => <Tag>{Object.keys(r.fieldMapping).length} 个</Tag>,
    },
    {
      title: '操作',
      width: 180,
      fixed: 'right',
      render: (_, r) => (
        <Space>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openEditDrawer(r)}>
            配置
          </Button>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => { openEditDrawer(r); setTimeout(() => setShowPreview(true), 200); }}>
            预览
          </Button>
        </Space>
      ),
    },
  ];

  // 预览内容
  const previewContent = useMemo(() => {
    if (!editingTpl) return '';
    const fm = drawerForm.getFieldsValue();
    const sep = fm.separator || editingTpl.separator || ',';
    const header = fm.headerFormat || editingTpl.headerFormat;
    const fields = [
      fm.fieldEmployeeNo || editingTpl.fieldMapping.employeeNo,
      fm.fieldName || editingTpl.fieldMapping.name,
      fm.fieldBankCard || editingTpl.fieldMapping.bankCard,
      fm.fieldAmount || editingTpl.fieldMapping.amount,
      fm.fieldRemark || editingTpl.fieldMapping.remark,
    ];
    const samples = [
      ['EMP0001', '张三', '6222021234567890123', '15800.50', '2026-06工资'],
      ['EMP0002', '李四', '6222021234567890456', '12300.00', '2026-06工资'],
      ['EMP0003', '王五', '6222021234567890789', '25600.80', '2026-06工资'],
      ['EMP0004', '赵六', '6222021234567890321', '8900.00', '2026-06工资'],
      ['EMP0005', '钱七', '6222021234567890654', '32000.00', '2026-06工资'],
    ];
    const lines: string[] = [];
    if (header) lines.push(header.replace('{date}', dayjs().format('YYYYMMDD')).replace('{count}', String(samples.length)).replace('{total}', '94601.30'));
    lines.push(fields.join(sep));
    samples.forEach((s) => lines.push(s.join(sep)));
    return lines.join('\n');
  }, [editingTpl, drawerForm, showPreview]);

  // ==== 日志列 ====
  const logColumns: ColumnsType<OpLogRow> = [
    { title: '时间', dataIndex: 'time', width: 180, render: (v) => <span className="text-neutral-600 font-mono text-xs">{v}</span> },
    { title: '操作人', dataIndex: 'operator', width: 150 },
    {
      title: '角色',
      dataIndex: 'role',
      width: 90,
      render: (v) => {
        const colorMap: Record<string, string> = { admin: 'red', hr: 'blue', finance: 'gold', manager: 'purple', employee: 'green' };
        return <Tag color={colorMap[v] || 'default'}>{ROLE_LABELS[v] || v}</Tag>;
      },
    },
    {
      title: '操作类型',
      dataIndex: 'opType',
      width: 120,
      render: (v) => <Tag className="!mx-0">{v}</Tag>,
    },
    { title: '操作内容', dataIndex: 'content' },
    { title: 'IP地址', dataIndex: 'ip', width: 150, render: (v) => <Text code className="!text-xs">{v}</Text> },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <Title level={3} className="!mb-1">系统设置</Title>
          <Paragraph type="secondary" className="!mb-0">
            配置个税税率、社保公积金比例、银行代发模板及查看操作日志
          </Paragraph>
        </div>
        <Space>
          <Tag icon={<SettingOutlined />} color="primary">配置中心</Tag>
        </Space>
      </div>

      <Card className="!rounded-xl !shadow-card !p-0">
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          tabPosition="left"
          className="!min-h-[640px]"
          items={[
            {
              key: 'tax',
              label: (
                <span className="flex items-center gap-2 py-1">
                  <span className="inline-block w-7 h-7 rounded-md bg-primary-100 text-primary-700 flex items-center justify-center text-sm">税</span>
                  个税税率配置
                </span>
              ),
              children: (
                <div className="px-2 py-1 animate-fade-in">
                  <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
                    <div>
                      <Title level={5} className="!mb-1">7级累进税率表</Title>
                      <Text type="secondary">按全年累计应纳税所得额计算，支持自定义每档参数</Text>
                    </div>
                    <Space>
                      {taxDirty && <Tag color="warning" icon={<ReloadOutlined spin={false} />}>有未保存变更</Tag>}
                      <Button icon={<PlusOutlined />} onClick={addTaxRow}>添加税级</Button>
                      <Button icon={<ReloadOutlined />} onClick={resetTaxRates}>重置默认</Button>
                      <Button type="primary" icon={<SaveOutlined />} onClick={saveTaxRates}>保存配置</Button>
                    </Space>
                  </div>
                  <Alert
                    type="info"
                    showIcon
                    className="mb-5"
                    message="个税计算规则"
                    description="应缴个税 = 全年累计应纳税所得额 × 税率 - 速算扣除数 - 已预缴税额"
                  />
                  <Table<TaxRateRow>
                    size="middle"
                    columns={taxColumns}
                    dataSource={taxRates}
                    pagination={false}
                    bordered
                    scroll={{ x: 1000 }}
                  />
                </div>
              ),
            },
            {
              key: 'social',
              label: (
                <span className="flex items-center gap-2 py-1">
                  <span className="inline-block w-7 h-7 rounded-md bg-accent-100 text-accent-700 flex items-center justify-center text-sm">保</span>
                  社保公积金配置
                </span>
              ),
              children: (
                <div className="px-2 py-1 animate-fade-in">
                  <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
                    <div>
                      <Title level={5} className="!mb-1">五险一金缴费比例</Title>
                      <Text type="secondary">个人与公司分别缴纳比例，所有比例按百分比输入</Text>
                    </div>
                    {socialSaved === 'success' && (
                      <Alert type="success" showIcon message="配置已成功保存" className="!mb-0" />
                    )}
                  </div>

                  <Form
                    form={socialForm}
                    layout="vertical"
                    initialValues={socialInitial}
                    onFinish={handleSocialSave}
                  >
                    <Divider orientation="left" className="!mb-4">
                      <span className="text-primary-700 font-medium">缴费比例 (%)</span>
                    </Divider>
                    <Row gutter={[20, 16]}>
                      {[
                        { field: 'pensionPersonalRate', label: '养老保险', side: '个人' },
                        { field: 'pensionCompanyRate', label: '养老保险', side: '公司' },
                        { field: 'medicalPersonalRate', label: '医疗保险', side: '个人' },
                        { field: 'medicalCompanyRate', label: '医疗保险', side: '公司' },
                        { field: 'unemploymentPersonalRate', label: '失业保险', side: '个人' },
                        { field: 'unemploymentCompanyRate', label: '失业保险', side: '公司' },
                        { field: 'injuryCompanyRate', label: '工伤保险', side: '公司' },
                        { field: 'maternityCompanyRate', label: '生育保险', side: '公司' },
                        { field: 'housingFundPersonalRate', label: '住房公积金', side: '个人' },
                        { field: 'housingFundCompanyRate', label: '住房公积金', side: '公司' },
                      ].map((item) => (
                        <Col xs={24} sm={12} md={8} lg={12 / 2} xl={24 / 5} key={item.field}>
                          <Form.Item
                            label={<span>{item.label}<Tag color={item.side === '个人' ? 'blue' : 'gold'} className="!ml-2">{item.side}</Tag></span>}
                            name={item.field}
                            rules={[{ required: true, message: '请输入' }]}
                          >
                            <InputNumber
                              style={{ width: '100%' }}
                              min={0}
                              max={100}
                              step={0.1}
                              precision={2}
                              addonAfter="%"
                              placeholder="0"
                            />
                          </Form.Item>
                        </Col>
                      ))}
                    </Row>

                    <Divider orientation="left" className="!mb-4 !mt-6">
                      <span className="text-primary-700 font-medium">缴费基数上下限 (元/月)</span>
                    </Divider>
                    <Row gutter={[20, 16]}>
                      {[
                        { field: 'socialBaseMin', label: '社保基数下限' },
                        { field: 'socialBaseMax', label: '社保基数上限' },
                        { field: 'housingFundBaseMin', label: '公积金基数下限' },
                        { field: 'housingFundBaseMax', label: '公积金基数上限' },
                      ].map((item) => (
                        <Col xs={24} sm={12} md={6} key={item.field}>
                          <Form.Item
                            label={item.label}
                            name={item.field}
                            rules={[{ required: true, message: '请输入' }]}
                          >
                            <InputNumber
                              style={{ width: '100%' }}
                              min={0}
                              step={10}
                              formatter={(num) => `¥ ${num}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                              parser={(str: any) => Number(str?.replace(/[¥\s,]/g, '') || 0)}
                            />
                          </Form.Item>
                        </Col>
                      ))}
                    </Row>

                    <div className="flex justify-end gap-3 mt-6 pt-5 border-t border-neutral-100">
                      <Button onClick={handleSocialReset} icon={<ReloadOutlined />}>重置默认</Button>
                      <Button type="primary" htmlType="submit" icon={<SaveOutlined />}>保存配置</Button>
                    </div>
                  </Form>
                </div>
              ),
            },
            {
              key: 'bank',
              label: (
                <span className="flex items-center gap-2 py-1">
                  <span className="inline-block w-7 h-7 rounded-md bg-success-100 text-success-700 flex items-center justify-center text-sm">银</span>
                  银行模板管理
                </span>
              ),
              children: (
                <div className="px-2 py-1 animate-fade-in">
                  <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
                    <div>
                      <Title level={5} className="!mb-1">银行代发模板列表</Title>
                      <Text type="secondary">配置各家银行的文件格式、编码方式、字段映射关系</Text>
                    </div>
                    <Space>
                      <Tag color="green">{templates.length} 个模板</Tag>
                    </Space>
                  </div>
                  <Table<BankTemplateRow>
                    size="middle"
                    columns={tplColumns}
                    dataSource={templates}
                    pagination={false}
                    bordered
                    rowKey="key"
                  />

                  <Drawer
                    title={
                      <Space>
                        <BankOutlined style={{ color: editingTpl?.color || PRIMARY }} />
                        <span>配置 - {editingTpl?.bankName || ''}</span>
                      </Space>
                    }
                    width={680}
                    open={drawerOpen}
                    onClose={closeDrawer}
                    extra={
                      <Space>
                        <Button onClick={() => setShowPreview((s) => !s)} icon={<EyeOutlined />}>
                          {showPreview ? '隐藏预览' : '测试预览'}
                        </Button>
                        <Button onClick={closeDrawer}>取消</Button>
                        <Button type="primary" icon={<SaveOutlined />} onClick={saveTemplate}>保存</Button>
                      </Space>
                    }
                  >
                    {editingTpl && (
                      <Form form={drawerForm} layout="vertical" className="mt-2">
                        <Row gutter={16}>
                          <Col span={12}>
                            <Form.Item label="文件格式" name="fileFormat" rules={[{ required: true }]}>
                              <Select options={[
                                { label: 'TXT 文本', value: 'txt' },
                                { label: 'CSV 逗号分隔', value: 'csv' },
                                { label: 'Excel 表格', value: 'excel' },
                              ]} />
                            </Form.Item>
                          </Col>
                          <Col span={12}>
                            <Form.Item label="文件编码" name="encoding" rules={[{ required: true }]}>
                              <Select options={[
                                { label: 'UTF-8', value: 'utf-8' },
                                { label: 'GBK (国标)', value: 'gbk' },
                              ]} />
                            </Form.Item>
                          </Col>
                        </Row>
                        <Row gutter={16}>
                          <Col span={12}>
                            <Form.Item label="分隔符" name="separator">
                              <Select options={[
                                { label: '逗号 (,)', value: ',' },
                                { label: '竖线 (|)', value: '|' },
                                { label: '制表符 (Tab)', value: '\t' },
                                { label: '分号 (;)', value: ';' },
                              ]} />
                            </Form.Item>
                          </Col>
                          <Col span={12}>
                            <Form.Item label="表头格式 (可选)" name="headerFormat" tooltip="支持占位符：{date}日期、{count}笔数、{total}总金额">
                              <Input placeholder="如：工商银行代发{date}|{count}|{total}" />
                            </Form.Item>
                          </Col>
                        </Row>

                        <Divider orientation="left" className="!mb-3 !mt-2">
                          <span className="text-sm text-primary-700">字段映射配置</span>
                        </Divider>
                        <Row gutter={16}>
                          {[
                            { f: 'fieldEmployeeNo', label: '工号字段名', tip: '系统内工号' },
                            { f: 'fieldName', label: '姓名字段名', tip: '员工姓名' },
                            { f: 'fieldBankCard', label: '卡号字段名', tip: '银行卡号' },
                            { f: 'fieldAmount', label: '金额字段名', tip: '实发金额' },
                            { f: 'fieldRemark', label: '备注字段名', tip: '备注说明' },
                          ].map((it) => (
                            <Col xs={24} sm={12} key={it.f}>
                              <Form.Item label={<span>{it.label}<Text type="secondary" className="text-xs ml-2">({it.tip})</Text></span>} name={it.f} rules={[{ required: true, message: '请输入字段名' }]}>
                                <Input />
                              </Form.Item>
                            </Col>
                          ))}
                        </Row>

                        {showPreview && (
                          <>
                            <Divider orientation="left" className="!mb-3 !mt-1">
                              <span className="text-sm text-accent-700"><FileTextOutlined /> 测试生成预览</span>
                            </Divider>
                            <div className="rounded-lg border-2 border-dashed border-accent-300 bg-accent-50/40 overflow-hidden">
                              <div className="flex items-center justify-between px-4 py-2 bg-accent-100/60 border-b border-accent-200">
                                <Text type="secondary" className="text-xs">预览文件内容（5条示例数据）</Text>
                                <Space>
                                  <Tag color="blue" className="!text-xs">{(drawerForm.getFieldValue('fileFormat') || editingTpl.fileFormat).toUpperCase()}</Tag>
                                  <Tag color="purple" className="!text-xs">{(drawerForm.getFieldValue('encoding') || editingTpl.encoding).toUpperCase()}</Tag>
                                </Space>
                              </div>
                              <pre className="bg-neutral-900 text-neutral-100 m-0 p-4 text-xs font-mono overflow-auto max-h-[320px] leading-relaxed">
                                {previewContent.split('\n').map((line, i) => (
                                  <div key={i} className="flex">
                                    <span className="text-neutral-500 w-8 text-right mr-3 select-none">{i + 1}</span>
                                    <span className="flex-1 whitespace-pre">{line || ' '}</span>
                                  </div>
                                ))}
                              </pre>
                            </div>
                          </>
                        )}
                      </Form>
                    )}
                  </Drawer>
                </div>
              ),
            },
            {
              key: 'log',
              label: (
                <span className="flex items-center gap-2 py-1">
                  <span className="inline-block w-7 h-7 rounded-md bg-neutral-200 text-neutral-700 flex items-center justify-center text-sm">志</span>
                  操作日志
                </span>
              ),
              children: (
                <div className="px-2 py-1 animate-fade-in">
                  <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
                    <div>
                      <Title level={5} className="!mb-1">系统操作日志</Title>
                      <Text type="secondary">记录所有用户登录、配置变更、业务操作的审计记录</Text>
                    </div>
                    <Space>
                      <Tag color="blue">{filteredLogs.length} / {allLogs.length} 条</Tag>
                      <Button icon={<ExportOutlined />} onClick={() => message.success('日志已导出为 Excel')}>导出日志</Button>
                    </Space>
                  </div>

                  <Card size="small" className="!mb-5 !rounded-lg !bg-neutral-50/60 !border-neutral-200">
                    <Row gutter={[12, 12]} align="middle">
                      <Col xs={24} sm={12} md={6}>
                        <Select
                          className="!w-full"
                          allowClear
                          placeholder="操作类型"
                          value={logFilter.opType || undefined}
                          onChange={(v) => setLogFilter((f) => ({ ...f, opType: v }))}
                          options={OP_TYPES.map((t) => ({ label: t, value: t }))}
                        />
                      </Col>
                      <Col xs={24} sm={12} md={5}>
                        <Select
                          className="!w-full"
                          allowClear
                          placeholder="角色"
                          value={logFilter.role || undefined}
                          onChange={(v) => setLogFilter((f) => ({ ...f, role: v }))}
                          options={ROLES.map((r) => ({ label: ROLE_LABELS[r], value: r }))}
                        />
                      </Col>
                      <Col xs={24} sm={12} md={6}>
                        <Input
                          allowClear
                          prefix={<SearchOutlined className="text-neutral-400" />}
                          placeholder="搜索操作人"
                          value={logFilter.operator || ''}
                          onChange={(e) => setLogFilter((f) => ({ ...f, operator: e.target.value }))}
                        />
                      </Col>
                      <Col xs={24} sm={12} md={5}>
                        <RangePicker
                          className="!w-full"
                          value={logFilter.range as unknown as [Dayjs, Dayjs]}
                          onChange={(v) => setLogFilter((f) => ({ ...f, range: v as [Dayjs, Dayjs] | null }))}
                        />
                      </Col>
                      <Col xs={24} md={2} className="!text-right">
                        <Button onClick={() => setLogFilter({})} size="middle">重置</Button>
                      </Col>
                    </Row>
                  </Card>

                  <Table<OpLogRow>
                    size="middle"
                    columns={logColumns}
                    dataSource={filteredLogs}
                    rowKey="key"
                    pagination={{
                      pageSize: 12,
                      showSizeChanger: true,
                      showQuickJumper: true,
                      showTotal: (t) => `共 ${t} 条记录`,
                    }}
                    scroll={{ x: 900 }}
                  />
                </div>
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
}
