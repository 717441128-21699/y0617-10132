import { useState, useMemo } from 'react';
import {
  Card,
  Typography,
  Steps,
  Button,
  Select,
  Statistic,
  Row,
  Col,
  Tag,
  Table,
  Space,
  Alert,
  message,
  Spin,
} from 'antd';
import {
  CheckCircleOutlined,
  WarningOutlined,
  CloseCircleOutlined,
  DownloadOutlined,
  UserOutlined,
  BankOutlined,
  FileTextOutlined,
  ReloadOutlined,
  EyeOutlined,
  EditOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { generateBankPayment, createDownloadFile } from '@/services/bankService';
import { getStorage } from '@/services/storageService';
import type { PayrollBatch, PayrollDetail, BankLog, BankPaymentResult } from '@/types';
import dayjs from 'dayjs';

const { Title, Paragraph, Text } = Typography;

interface BankInfo {
  code: string;
  name: string;
  shortName: string;
  color: string;
  bgColor: string;
  format: string;
  encoding: string;
  icon: string;
}

const BANKS: BankInfo[] = [
  {
    code: 'ICBC',
    name: '中国工商银行',
    shortName: '工商银行',
    color: '#C8161D',
    bgColor: '#FEF2F2',
    format: 'TXT',
    encoding: 'GBK',
    icon: '🏦',
  },
  {
    code: 'CCB',
    name: '中国建设银行',
    shortName: '建设银行',
    color: '#004B97',
    bgColor: '#EFF6FF',
    format: 'CSV',
    encoding: 'UTF-8',
    icon: '🏛️',
  },
  {
    code: 'CMB',
    name: '招商银行',
    shortName: '招商银行',
    color: '#C7000B',
    bgColor: '#FFF1F2',
    format: 'TXT',
    encoding: 'UTF-8',
    icon: '💰',
  },
  {
    code: 'BOC',
    name: '中国银行',
    shortName: '中国银行',
    color: '#C8102E',
    bgColor: '#FEF2F2',
    format: 'CSV',
    encoding: 'UTF-8',
    icon: '🏧',
  },
  {
    code: 'ABC',
    name: '中国农业银行',
    shortName: '农业银行',
    color: '#00A650',
    bgColor: '#F0FDF4',
    format: 'TXT',
    encoding: 'GBK',
    icon: '🌾',
  },
  {
    code: 'BOCOM',
    name: '交通银行',
    shortName: '交通银行',
    color: '#00438B',
    bgColor: '#EFF6FF',
    format: 'Excel',
    encoding: 'UTF-8',
    icon: '🚂',
  },
];

interface ValidationError {
  key: string;
  name: string;
  employeeNo: string;
  reason: string;
  type: 'pass' | 'warning' | 'error';
}

export default function BankPayment() {
  const [currentStep, setCurrentStep] = useState(0);
  const [selectedBank, setSelectedBank] = useState<BankInfo | null>(null);
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [paymentResult, setPaymentResult] = useState<BankPaymentResult | null>(null);
  const [downloading, setDownloading] = useState(false);

  const batches = getStorage<PayrollBatch[]>('payrollBatches', []);
  const lockedBatches = batches.filter((b) => b.status === 'locked' || b.status === 'approved' || b.status === 'paid');
  const payrollDetails = getStorage<PayrollDetail[]>('payrollDetails', []);
  const bankLogs = getStorage<BankLog[]>('bankLogs', []);

  const batchOptions = lockedBatches.map((b) => ({
    label: `${b.month} (${b.totalEmployees}人 - ¥${(b.totalNet || 0).toLocaleString()})`,
    value: b.id,
  }));

  const selectedBatch = lockedBatches.find((b) => b.id === selectedBatchId);

  const batchDetails = useMemo(() => {
    if (!selectedBatchId) return [];
    return payrollDetails.filter((d) => d.batchId === selectedBatchId);
  }, [selectedBatchId, payrollDetails]);

  const validation = useMemo(() => {
    if (batchDetails.length === 0) {
      return { pass: 0, warning: 0, error: 0, errors: [] as ValidationError[] };
    }
    const errors: ValidationError[] = [];
    let pass = 0;
    let warning = 0;
    let error = 0;

    batchDetails.forEach((detail, idx) => {
      const detailErrors: string[] = [];
      const detailWarnings: string[] = [];
      const amount = detail.netSalary ?? detail.totalNet ?? 0;
      const bankAccount = detail.bankAccount ?? '';
      const name = detail.name ?? detail.employeeName ?? '';

      if (!bankAccount || bankAccount.length < 15) {
        detailErrors.push('银行卡号为空或格式错误');
      } else if (!/^\d{15,22}$/.test(bankAccount)) {
        detailErrors.push('银行卡号格式错误');
      }

      if (amount <= 0) {
        detailErrors.push('金额为0或负数');
      }

      if (amount > 50000) {
        detailWarnings.push('金额超过5万');
      }

      if (/[^\u4e00-\u9fa5a-zA-Z·]/.test(name) && name.length > 0) {
        detailWarnings.push('姓名包含生僻字或特殊字符');
      }

      if (detailErrors.length > 0) {
        error++;
        errors.push({
          key: `e-${idx}`,
          name,
          employeeNo: detail.employeeNo,
          reason: detailErrors.join('；'),
          type: 'error',
        });
      } else if (detailWarnings.length > 0) {
        warning++;
        errors.push({
          key: `w-${idx}`,
          name,
          employeeNo: detail.employeeNo,
          reason: detailWarnings.join('；'),
          type: 'warning',
        });
      } else {
        pass++;
        errors.push({
          key: `p-${idx}`,
          name,
          employeeNo: detail.employeeNo,
          reason: '校验通过',
          type: 'pass',
        });
      }
    });

    return { pass, warning, error, errors };
  }, [batchDetails]);

  const handleNext = async () => {
    if (currentStep === 0 && !selectedBank) {
      message.warning('请选择银行');
      return;
    }
    if (currentStep === 1 && !selectedBatchId) {
      message.warning('请选择批次');
      return;
    }
    if (currentStep === 2 && validation.error > 0) {
      message.warning(`存在 ${validation.error} 条错误记录，请先修复`);
      return;
    }
    if (currentStep === 2) {
      setLoading(true);
      try {
        await new Promise((r) => setTimeout(r, 800));
        const result = generateBankPayment({
          bankCode: (selectedBank?.code || 'ICBC') as Parameters<typeof generateBankPayment>[0]['bankCode'],
          batchId: selectedBatchId!,
          payrollDetails: batchDetails,
        });
        setPaymentResult(result);
        message.success('文件生成成功');
      } catch (e) {
        message.error('生成失败');
      } finally {
        setLoading(false);
      }
    }
    setCurrentStep((s) => Math.min(s + 1, 3));
  };

  const handlePrev = () => setCurrentStep((s) => Math.max(s - 1, 0));
  const handleReset = () => {
    setCurrentStep(0);
    setSelectedBank(null);
    setSelectedBatchId(null);
    setPaymentResult(null);
  };

  const handleDownload = () => {
    if (!paymentResult) return;
    setDownloading(true);
    try {
      createDownloadFile(paymentResult.content || paymentResult.fileContent || '', paymentResult.fileName, paymentResult.encoding);
      message.success(`已下载 ${paymentResult.fileName}`);
    } finally {
      setTimeout(() => setDownloading(false), 500);
    }
  };

  const errorColumns: ColumnsType<ValidationError> = [
    {
      title: '状态',
      dataIndex: 'type',
      width: 80,
      render: (t: ValidationError['type']) =>
        t === 'pass' ? (
          <Tag color="success" icon={<CheckCircleOutlined />}>通过</Tag>
        ) : t === 'warning' ? (
          <Tag color="warning" icon={<WarningOutlined />}>警告</Tag>
        ) : (
          <Tag color="danger" icon={<CloseCircleOutlined />}>失败</Tag>
        ),
    },
    { title: '姓名', dataIndex: 'name', width: 100 },
    { title: '工号', dataIndex: 'employeeNo', width: 100 },
    { title: '错误原因', dataIndex: 'reason' },
    {
      title: '操作',
      width: 140,
      render: (_, record) => (
        <Space>
          <Button type="link" size="small" icon={<EditOutlined />} disabled={record.type === 'pass'}>
            修复
          </Button>
          <Button type="link" size="small" icon={<EyeOutlined />}>
            档案
          </Button>
        </Space>
      ),
    },
  ];

  const logColumns: ColumnsType<BankLog> = [
    { title: '银行', dataIndex: 'bankCode', render: (c: string) => BANKS.find((b) => b.code === c)?.shortName || c },
    { title: '批次', dataIndex: 'batchId', render: (v: string) => v.slice(-8) },
    { title: '时间', dataIndex: 'createdAt', render: (v: string) => dayjs(v).format('YYYY-MM-DD HH:mm') },
    { title: '操作人', dataIndex: 'operator' },
    { title: '总金额', dataIndex: 'totalAmount', render: (v: number) => `¥${v.toLocaleString()}` },
    {
      title: '下载',
      render: () => <Button type="link" size="small" icon={<DownloadOutlined />}>重新下载</Button>,
    },
  ];

  const previewLines = (paymentResult?.content || paymentResult?.fileContent || '').split('\r\n').slice(0, 20);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <Title level={3} className="!mb-1">银行代发中心</Title>
          <Paragraph type="secondary" className="!mb-0">
            选择银行和批次，数据校验后生成并下载银行代发文件
          </Paragraph>
        </div>
        <Space>
          <Tag color="primary">可生成批次 {lockedBatches.length}</Tag>
          <Tag color="success">本月已生成 {bankLogs.filter((l) => l.createdAt.startsWith(dayjs().format('YYYY-MM'))).length}</Tag>
          <Button icon={<ReloadOutlined />} onClick={handleReset}>重置流程</Button>
        </Space>
      </div>

      <Card className="!rounded-xl !shadow-card">
        <Steps
          current={currentStep}
          onChange={setCurrentStep}
          items={[
            { title: '选择银行', icon: <BankOutlined /> },
            { title: '确认批次', icon: <FileTextOutlined /> },
            { title: '数据校验', icon: <CheckCircleOutlined /> },
            { title: '生成下载', icon: <DownloadOutlined /> },
          ]}
          className="mb-8"
        />

        {currentStep === 0 && (
          <div>
            <Title level={5} className="!mb-4">选择代发银行</Title>
            <Row gutter={[16, 16]}>
              {BANKS.map((bank) => {
                const selected = selectedBank?.code === bank.code;
                return (
                  <Col xs={24} sm={12} lg={8} xl={4} key={bank.code}>
                    <div
                      onClick={() => setSelectedBank(bank)}
                      className={`cursor-pointer rounded-xl border-2 p-4 transition-all duration-200 relative ${
                        selected
                          ? 'border-[#c9a961] bg-gradient-to-br from-[#c9a961]/10 to-[#c9a961]/5 shadow-lg scale-[1.02]'
                          : 'border-neutral-200 bg-white hover:border-primary-300 hover:shadow-md'
                      }`}
                    >
                      {selected && (
                        <div className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-[#c9a961] text-white flex items-center justify-center shadow-md">
                          <CheckCircleOutlined />
                        </div>
                      )}
                      <div className="flex items-center gap-3 mb-3">
                        <div
                          className="w-11 h-11 rounded-xl flex items-center justify-center text-2xl shadow-sm"
                          style={{ backgroundColor: bank.bgColor, color: bank.color }}
                        >
                          {bank.icon}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span
                              className="w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: bank.color }}
                            />
                            <Text strong style={{ color: bank.color }}>{bank.shortName}</Text>
                          </div>
                        </div>
                      </div>
                      <div className="text-sm font-medium text-neutral-800 mb-2">{bank.name}</div>
                      <div className="flex gap-2">
                        <Tag color="blue" className="!mx-0 !mb-0">{bank.format}</Tag>
                        <Tag color="purple" className="!mx-0 !mb-0">{bank.encoding}</Tag>
                      </div>
                    </div>
                  </Col>
                );
              })}
            </Row>
          </div>
        )}

        {currentStep === 1 && (
          <div>
            <Title level={5} className="!mb-4">确认发薪批次</Title>
            <Row gutter={[24, 24]}>
              <Col xs={24} lg={10}>
                <div className="space-y-3">
                  <label className="block text-sm font-medium text-neutral-700">选择月份批次</label>
                  <Select
                    size="large"
                    className="!w-full"
                    placeholder="请选择已锁定的批次"
                    options={batchOptions}
                    value={selectedBatchId || undefined}
                    onChange={setSelectedBatchId}
                    allowClear
                    notFoundContent="暂无可用批次"
                  />
                  <Text type="secondary" className="text-xs">
                    仅显示已锁定、已审批、已发放的批次
                  </Text>
                  {selectedBank && (
                    <Alert
                      type="info"
                      showIcon
                      className="mt-4"
                      message={`已选择银行：${selectedBank.name}`}
                      description={`文件格式 ${selectedBank.format}，编码 ${selectedBank.encoding}`}
                    />
                  )}
                </div>
              </Col>
              <Col xs={24} lg={14}>
                <div className="h-full rounded-xl border-2 border-dashed border-neutral-200 p-6">
                  {selectedBatch ? (
                    <div className="animate-fade-in">
                      <div className="flex items-center gap-2 mb-5">
                        <BankOutlined className="text-primary-600 text-xl" />
                        <Text strong className="text-base">批次预览</Text>
                      </div>
                      <Row gutter={[16, 16]}>
                        <Col span={8}>
                          <div className="rounded-xl bg-primary-50 p-4 text-center">
                            <UserOutlined className="text-2xl text-primary-600" />
                            <Statistic
                              title="总人数"
                              value={selectedBatch.totalEmployees}
                              suffix="人"
                              className="!mt-2"
                            />
                          </div>
                        </Col>
                        <Col span={8}>
                          <div className="rounded-xl bg-accent-50 p-4 text-center">
                            <BankOutlined className="text-2xl text-accent-600" />
                            <Statistic
                              title="总金额"
                              value={selectedBatch.totalNet || 0}
                              precision={2}
                              prefix="¥"
                              className="!mt-2"
                            />
                          </div>
                        </Col>
                        <Col span={8}>
                          <div className="rounded-xl bg-success-50 p-4 text-center">
                            <FileTextOutlined className="text-2xl text-success-600" />
                            <Statistic
                              title="平均金额"
                              value={selectedBatch.totalNet ? Math.round(selectedBatch.totalNet / selectedBatch.totalEmployees) : 0}
                              prefix="¥"
                              className="!mt-2"
                            />
                          </div>
                        </Col>
                      </Row>
                      <div className="mt-5 pt-5 border-t border-neutral-100 flex justify-between text-sm">
                        <span className="text-neutral-500">批次状态</span>
                        <Tag color="green" className="!mx-0">
                          {selectedBatch.status === 'locked' ? '已锁定' : selectedBatch.status === 'approved' ? '已审批' : '已发放'}
                        </Tag>
                      </div>
                    </div>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-neutral-400 py-10">
                      <div className="text-5xl mb-3">📋</div>
                      <div className="text-base">请先选择批次</div>
                    </div>
                  )}
                </div>
              </Col>
            </Row>
          </div>
        )}

        {currentStep === 2 && (
          <Spin spinning={loading}>
            <div>
              <Title level={5} className="!mb-4">数据校验结果</Title>
              <Row gutter={[16, 16]} className="mb-6">
                <Col xs={24} sm={8}>
                  <div className="rounded-xl border-2 border-success-200 bg-success-50 p-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm text-success-700 mb-1">✅ 通过</div>
                        <div className="text-3xl font-bold text-success-600">{validation.pass}</div>
                      </div>
                      <CheckCircleOutlined className="text-5xl text-success-400" />
                    </div>
                    <div className="mt-2 text-xs text-success-600/80">
                      卡号格式正确、金额范围合理
                    </div>
                  </div>
                </Col>
                <Col xs={24} sm={8}>
                  <div className="rounded-xl border-2 border-warning-200 bg-warning-50 p-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm text-warning-700 mb-1">⚠️ 警告</div>
                        <div className="text-3xl font-bold text-warning-600">{validation.warning}</div>
                      </div>
                      <WarningOutlined className="text-5xl text-warning-400" />
                    </div>
                    <div className="mt-2 text-xs text-warning-600/80">
                      大额金额、生僻字等，需人工确认
                    </div>
                  </div>
                </Col>
                <Col xs={24} sm={8}>
                  <div className="rounded-xl border-2 border-danger-200 bg-danger-50 p-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm text-danger-700 mb-1">❌ 失败</div>
                        <div className="text-3xl font-bold text-danger-600">{validation.error}</div>
                      </div>
                      <CloseCircleOutlined className="text-5xl text-danger-400" />
                    </div>
                    <div className="mt-2 text-xs text-danger-600/80">
                      必须修复后才能生成文件
                    </div>
                  </div>
                </Col>
              </Row>

              {validation.error > 0 && (
                <Alert
                  type="error"
                  showIcon
                  className="mb-4"
                  message={`存在 ${validation.error} 条错误记录`}
                  description="请点击「修复」按钮跳转到员工档案进行修正"
                />
              )}
              {validation.warning > 0 && validation.error === 0 && (
                <Alert
                  type="warning"
                  showIcon
                  className="mb-4"
                  message={`存在 ${validation.warning} 条警告记录`}
                  description="警告不影响生成，建议人工确认后继续"
                />
              )}

              <Table<ValidationError>
                size="middle"
                columns={errorColumns}
                dataSource={validation.errors}
                pagination={{ pageSize: 8, showSizeChanger: false }}
                scroll={{ y: 320 }}
                rowClassName={(r) =>
                  r.type === 'error' ? 'bg-danger-50/30' : r.type === 'warning' ? 'bg-warning-50/30' : ''
                }
              />
            </div>
          </Spin>
        )}

        {currentStep === 3 && paymentResult && (
          <div className="animate-fade-in">
            <Title level={5} className="!mb-4">生成并下载代发文件</Title>
            <Row gutter={[24, 24]}>
              <Col xs={24} lg={10}>
                <Card className="!rounded-xl !border-2 !border-[#c9a961]/30 !bg-gradient-to-br !from-[#c9a961]/5 !to-transparent">
                  <div className="text-center py-4">
                    <div
                      className={`mx-auto w-24 h-24 rounded-2xl flex items-center justify-center text-5xl mb-5 shadow-md ${
                        downloading ? 'animate-pulse' : 'hover:scale-105 transition-transform'
                      }`}
                      style={{
                        background: `linear-gradient(135deg, ${selectedBank?.bgColor || '#EFF6FF'}, #ffffff)`,
                      }}
                    >
                      {selectedBank?.icon || '📄'}
                    </div>
                    <div className="text-xl font-bold mb-1" style={{ color: selectedBank?.color || '#1e3a5f' }}>
                      {paymentResult.bankName || selectedBank?.name}
                    </div>
                    <div className="text-sm text-neutral-500 mb-6">
                      {paymentResult.totalRecords || paymentResult.totalCount} 笔记录 / ¥{paymentResult.totalAmount.toLocaleString()}
                    </div>

                    <Button
                      type="primary"
                      size="large"
                      icon={<DownloadOutlined spin={downloading} />}
                      onClick={handleDownload}
                      loading={downloading}
                      block
                      className="!h-12 !text-base !font-semibold !shadow-lg hover:!shadow-xl !bg-gradient-to-r !from-[#1e3a5f] !to-[#335c90]"
                    >
                      下载{selectedBank?.shortName || '银行'}代发文件
                    </Button>

                    <div className="mt-5 p-3 rounded-lg bg-neutral-50 text-sm">
                      <div className="text-neutral-500 mb-1">文件名</div>
                      <div className="font-mono text-neutral-800 break-all">{paymentResult.fileName}</div>
                    </div>
                    <div className="mt-3 flex justify-around text-xs text-neutral-500">
                      <div>编码：{paymentResult.encoding}</div>
                      <div>格式：{selectedBank?.format}</div>
                    </div>
                  </div>
                </Card>
              </Col>
              <Col xs={24} lg={14}>
                <Card
                  title="文件内容预览（前20行）"
                  size="small"
                  className="!rounded-xl"
                  extra={<Tag color="blue">{previewLines.length} 行</Tag>}
                >
                  <pre className="bg-neutral-900 text-neutral-100 rounded-lg p-4 text-xs font-mono overflow-auto max-h-[320px] leading-relaxed">
                    {previewLines.length > 0 ? (
                      previewLines.map((line, i) => (
                        <div key={i} className="flex">
                          <span className="text-neutral-500 w-8 text-right mr-3 select-none">{i + 1}</span>
                          <span className="flex-1 whitespace-pre">{line || ' '}</span>
                        </div>
                      ))
                    ) : (
                      <div className="text-neutral-500 text-center py-8">（空文件）</div>
                    )}
                  </pre>
                </Card>
              </Col>
            </Row>

            <Card title="生成记录日志" size="small" className="!rounded-xl mt-6">
              <Table<BankLog>
                size="middle"
                columns={logColumns}
                dataSource={[...bankLogs].reverse().slice(0, 10)}
                pagination={false}
                rowKey="id"
              />
            </Card>
          </div>
        )}

        <div className="flex justify-between mt-8 pt-6 border-t border-neutral-100">
          <Button onClick={handlePrev} disabled={currentStep === 0} size="large">
            上一步
          </Button>
          <Space>
            {currentStep === 3 && (
              <Button size="large" onClick={handleReset} icon={<ReloadOutlined />}>
                新建流程
              </Button>
            )}
            <Button
              type="primary"
              size="large"
              onClick={handleNext}
              disabled={currentStep === 3 || loading}
              loading={loading}
            >
              {currentStep === 2 ? '生成文件' : '下一步'}
            </Button>
          </Space>
        </div>
      </Card>
    </div>
  );
}
