import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Card,
  Button,
  Tag,
  Space,
  Row,
  Col,
  Descriptions,
  Divider,
  Modal,
  Form,
  Input,
  message,
  Collapse,
  Tooltip,
  Empty,
  List,
  Avatar,
} from 'antd';
import {
  ArrowLeftOutlined,
  CheckCircleOutlined,
  QuestionCircleOutlined,
  PrinterOutlined,
  DownloadOutlined,
  LockOutlined,
  UserOutlined,
  CalendarOutlined,
  BankOutlined,
  FileTextOutlined,
  SendOutlined,
  UploadOutlined,
  SafetyCertificateOutlined,
  RiseOutlined,
} from '@ant-design/icons';
import type { CollapseProps } from 'antd';
import dayjs from 'dayjs';
import jsPDF from 'jspdf';
import { useAppStore } from '@/store';
import { verifyLastFourDigits, maskBankAccount } from '@/services/cryptoService';
import type { Payslip, PayrollDetail, UserRole, PayslipQuestion, EarningItems, DeductionItems } from '@/types';

const { TextArea } = Input;

const STATUS_CONFIG: Record<Payslip['status'], { color: string; text: string }> = {
  unread: { color: 'default', text: '未读' },
  read: { color: 'blue', text: '已读' },
  questioned: { color: 'orange', text: '有疑问' },
  replied: { color: 'cyan', text: '已回复' },
  confirmed: { color: 'green', text: '已确认' },
};

const convertToChineseMoney = (n: number): string => {
  if (n === 0) return '零元整';
  const fraction = ['角', '分'];
  const digit = ['零', '壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖'];
  const unit = [['元', '万', '亿'], ['', '拾', '佰', '仟']];
  let head = n < 0 ? '欠' : '';
  n = Math.abs(n);
  let s = '';
  for (let i = 0; i < fraction.length; i++) {
    s += (digit[Math.floor(n * 10 * Math.pow(10, i)) % 10] + fraction[i]).replace(/零./, '');
  }
  s = s || '整';
  n = Math.floor(n);
  for (let i = 0; i < unit[0].length && n > 0; i++) {
    let p = '';
    for (let j = 0; j < unit[1].length && n > 0; j++) {
      p = digit[n % 10] + unit[1][j] + p;
      n = Math.floor(n / 10);
    }
    s = p.replace(/(零.)*零$/, '').replace(/^$/, '零') + unit[0][i] + s;
  }
  return head + s.replace(/(零.)*零元/, '元').replace(/(零.)+/g, '零').replace(/^整$/, '零元整');
};

export default function PayslipDetail() {
  const navigate = useNavigate();
  const { id = '' } = useParams<{ id: string }>();
  const {
    user,
    currentUser,
    initMockData,
    getPayslipById,
    payrollDetails,
    employees,
    markPayslipRead,
    confirmPayslip,
    addPayslipQuestion,
    replyPayslipQuestion,
  } = useAppStore();

  const activeUser = currentUser || user;
  const userRole: UserRole = (activeUser?.role as UserRole) || 'employee';
  const isHR = userRole === 'hr' || userRole === 'admin' || userRole === 'finance';
  const isEmployee = userRole === 'employee' || userRole === 'manager';

  const payslip = useMemo(() => getPayslipById(id), [id, getPayslipById]);
  const payrollDetail = useMemo<PayrollDetail | undefined>(() => {
    return payrollDetails.find((pd) => pd.id === payslip?.payrollDetailId);
  }, [payrollDetails, payslip]);
  const employee = useMemo(() => {
    return employees.find(
      (e) =>
        e.id === payslip?.employeeId ||
        e.employeeNo === payslip?.employeeNo ||
        e.employeeNo === payrollDetail?.employeeNo
    );
  }, [employees, payslip, payrollDetail]);

  const [isVerified, setIsVerified] = useState(false);
  const [verifyDigits, setVerifyDigits] = useState<string[]>(['', '', '', '']);
  const [verifyError, setVerifyError] = useState(false);
  const [verifyShaking, setVerifyShaking] = useState(false);
  const [overlayLeaving, setOverlayLeaving] = useState(false);
  const inputsRef = useRef<any[]>([]);

  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [questionModalOpen, setQuestionModalOpen] = useState(false);
  const [questionText, setQuestionText] = useState('');
  const [replyInputs, setReplyInputs] = useState<Record<string, string>>({});
  const [questionForm] = Form.useForm();

  useEffect(() => {
    initMockData();
  }, [initMockData]);

  useEffect(() => {
    if (isHR && payslip) {
      setIsVerified(true);
      if (payslip.status === 'unread') {
        markPayslipRead(payslip.id);
      }
    }
  }, [isHR, payslip, markPayslipRead]);

  useEffect(() => {
    if (isVerified && payslip && payslip.status === 'unread') {
      markPayslipRead(payslip.id);
    }
  }, [isVerified, payslip, markPayslipRead]);

  const handleDigitChange = (index: number, value: string) => {
    const digit = value.replace(/\D/g, '').slice(-1);
    const newDigits = [...verifyDigits];
    newDigits[index] = digit;
    setVerifyDigits(newDigits);
    setVerifyError(false);

    if (digit && index < 3) {
      inputsRef.current[index + 1]?.focus?.();
    }

    if (newDigits.every((d) => d !== '')) {
      const input = newDigits.join('');
      const empNo = payrollDetail?.employeeNo || employee?.employeeNo || payslip?.employeeNo || activeUser?.employeeId || '';
      setTimeout(() => {
        if (verifyLastFourDigits(input, empNo)) {
          setOverlayLeaving(true);
          setTimeout(() => {
            setIsVerified(true);
          }, 500);
        } else {
          setVerifyError(true);
          setVerifyShaking(true);
          setTimeout(() => setVerifyShaking(false), 500);
          message.error('验证失败，请检查工号后四位');
          setVerifyDigits(['', '', '', '']);
          inputsRef.current[0]?.focus?.();
        }
      }, 200);
    }
  };

  const handleDigitKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !verifyDigits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus?.();
    }
  };

  const handleConfirmPayslip = () => {
    setConfirmModalOpen(true);
  };

  const doConfirm = () => {
    if (payslip) {
      confirmPayslip(payslip.id);
      message.success('工资条已确认签收');
      setConfirmModalOpen(false);
    }
  };

  const handleOpenQuestion = () => {
    setQuestionText('');
    questionForm.resetFields();
    setQuestionModalOpen(true);
  };

  const handleSubmitQuestion = async () => {
    try {
      await questionForm.validateFields();
      if (payslip) {
        addPayslipQuestion(payslip.id, questionText);
        message.success('疑问已提交，HR会尽快回复');
        setQuestionModalOpen(false);
      }
    } catch {
      // 校验失败
    }
  };

  const handleSendReply = (questionId: string) => {
    const reply = replyInputs[questionId]?.trim();
    if (!reply) {
      message.warning('请输入回复内容');
      return;
    }
    if (payslip) {
      replyPayslipQuestion(payslip.id, questionId, reply);
      setReplyInputs({ ...replyInputs, [questionId]: '' });
      message.success('回复已发送');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = () => {
    if (!payslip || !payrollDetail) {
      message.warning('数据不完整，无法生成PDF');
      return;
    }

    const doc = new jsPDF('p', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 20;
    let y = 25;

    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text('PAYSLIP', pageWidth / 2, y, { align: 'center' });
    y += 8;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('\u5DE5 \u8D44 \u6761', pageWidth / 2, y, { align: 'center' });
    y += 10;

    doc.setDrawColor(201, 169, 97);
    doc.setLineWidth(0.5);
    doc.line(margin, y, pageWidth - margin, y);
    y += 10;

    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(`Month: ${payslip.month}`, margin, y);
    doc.text(`ID: ${payslip.id.slice(-12)}`, pageWidth - margin, y, { align: 'right' });
    y += 8;

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Employee: ${payrollDetail.name || payrollDetail.employeeName || employee?.name || '-'}`, margin, y);
    y += 6;
    doc.text(`Employee No: ${payrollDetail.employeeNo || '-'}`, margin, y);
    y += 6;
    doc.text(`Department: ${payrollDetail.department || employee?.department || '-'}`, margin, y);
    y += 10;

    const earnings: Record<string, number> = (payrollDetail.earnings as unknown as Record<string, number>) || {};
    const deductions: Record<string, number> = (payrollDetail.deductions as unknown as Record<string, number>) || {};

    doc.setFillColor(239, 246, 255);
    doc.roundedRect(margin, y, pageWidth - 2 * margin, 8, 2, 2, 'F');
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 58, 95);
    doc.text('EARNINGS (\u5E94\u53D1\u5DE5\u8D44)', margin + 4, y + 5.5);
    y += 14;
    doc.setTextColor(0, 0, 0);

    const addRow = (label: string, amount: number, indent = 0) => {
      if (y > 260) {
        doc.addPage();
        y = 25;
      }
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text(`${' '.repeat(indent)}${label}`, margin + 4 + indent, y);
      doc.text(`${amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, pageWidth - margin - 4, y, { align: 'right' });
      y += 6;
    };

    doc.setFont('helvetica', 'normal');
    addRow('Base Salary (\u5E95\u85AA)', earnings.baseSalary ?? payrollDetail.baseSalary ?? 0);
    addRow('Position Allowance (\u5C97\u4F4D\u6D25\u8D34)', earnings.positionAllowance ?? payrollDetail.positionAllowance ?? 0);
    addRow('Overtime Weekday (\u5DE5\u4F5C\u65E5\u52A0\u73ED)', earnings.overtimeNormal ?? 0);
    addRow('Overtime Weekend (\u5468\u672B\u52A0\u73ED)', earnings.overtimeWeekend ?? 0);
    addRow('Overtime Holiday (\u6CD5\u5B9A\u5047\u52A0\u73ED)', earnings.overtimeHoliday ?? 0);
    addRow('Full Attendance (\u5168\u52E4\u5956)', earnings.fullAttendanceBonus ?? 0);
    addRow('Performance Bonus (\u7EE9\u6548\u5956\u91D1)', earnings.performanceBonus ?? payrollDetail.performanceBonus ?? 0);

    doc.setFont('helvetica', 'bold');
    const totalEarnings = earnings.totalEarnings ?? payrollDetail.totalGross ?? 0;
    y += 2;
    doc.setDrawColor(100);
    doc.setLineWidth(0.3);
    doc.line(margin + 4, y, pageWidth - margin - 4, y);
    y += 6;
    doc.text('TOTAL EARNINGS (\u5E94\u53D1\u5408\u8BA1)', margin + 4, y);
    doc.setTextColor(30, 58, 95);
    doc.text(`${totalEarnings.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, pageWidth - margin - 4, y, { align: 'right' });
    doc.setTextColor(0, 0, 0);
    y += 12;

    doc.setFillColor(254, 242, 242);
    doc.roundedRect(margin, y, pageWidth - 2 * margin, 8, 2, 2, 'F');
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(185, 28, 28);
    doc.text('DEDUCTIONS (\u6263\u9664\u9879)', margin + 4, y + 5.5);
    y += 14;
    doc.setTextColor(0, 0, 0);

    doc.setFont('helvetica', 'normal');
    addRow('Pension (\u517B\u8001\u4FDD\u9669)', deductions.pension ?? payrollDetail.socialPension ?? 0);
    addRow('Medical (\u533B\u7597\u4FDD\u9669)', deductions.medical ?? payrollDetail.socialMedical ?? 0);
    addRow('Unemployment (\u5931\u4E1A\u4FDD\u9669)', deductions.unemployment ?? payrollDetail.socialUnemployment ?? 0);
    const socialSub = (deductions.socialTotal ?? payrollDetail.totalSocialHousing ?? 0) - (deductions.housingFund ?? payrollDetail.housingFund ?? 0);
    addRow('Social Subtotal (\u793E\u4FDD\u5C0F\u8BA1)', Math.max(0, socialSub));
    addRow('Housing Fund (\u4F4F\u623F\u516C\u79EF\u91D1)', deductions.housingFund ?? payrollDetail.housingFund ?? 0);
    addRow('Income Tax (\u4E2A\u4EBA\u6240\u5F97\u7A0E)', deductions.individualTax ?? payrollDetail.currentTax ?? 0);
    addRow('Attendance Ded (\u8003\u52E4\u6263\u6B3E)', deductions.attendanceDeduction ?? payrollDetail.attendanceDeduction ?? 0);
    addRow('Other Ded (\u5176\u4ED6\u6263\u6B3E)', deductions.otherDeductions ?? payrollDetail.otherDeduction ?? 0);

    doc.setFont('helvetica', 'bold');
    const totalDeductions = deductions.totalDeductions ?? payrollDetail.totalDeduction ?? 0;
    y += 2;
    doc.setDrawColor(100);
    doc.setLineWidth(0.3);
    doc.line(margin + 4, y, pageWidth - margin - 4, y);
    y += 6;
    doc.text('TOTAL DEDUCTIONS (\u6263\u9664\u5408\u8BA1)', margin + 4, y);
    doc.setTextColor(185, 28, 28);
    doc.text(`${totalDeductions.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, pageWidth - margin - 4, y, { align: 'right' });
    doc.setTextColor(0, 0, 0);
    y += 12;

    doc.setFillColor(254, 249, 231);
    doc.roundedRect(margin, y, pageWidth - 2 * margin, 14, 3, 3, 'F');
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(201, 169, 97);
    doc.text('NET SALARY (\u5B9E\u53D1\u91D1\u989D)', margin + 6, y + 9);
    const netSalary = payrollDetail.netSalary ?? payrollDetail.totalNet ?? 0;
    doc.text(`CNY ${netSalary.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, pageWidth - margin - 6, y + 9, { align: 'right' });
    doc.setTextColor(0, 0, 0);
    y += 22;

    doc.setFontSize(8);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(120);
    doc.text(`Generated: ${dayjs().format('YYYY-MM-DD HH:mm:ss')}`, pageWidth / 2, y, { align: 'center' });

    doc.save(`Payslip_${payslip.month}_${payrollDetail.employeeNo || 'employee'}.pdf`);
    message.success('PDF下载成功');
  };

  const stCfg = payslip ? STATUS_CONFIG[payslip.status] : null;

  const gross =
    payrollDetail?.earnings?.totalEarnings ??
    payrollDetail?.totalGross ??
    0;
  const totalDeductions =
    payrollDetail?.deductions?.totalDeductions ??
    payrollDetail?.totalDeduction ??
    0;
  const net = payrollDetail?.netSalary ?? payrollDetail?.totalNet ?? 0;

  const taxItems: CollapseProps['items'] = [
    {
      key: '1',
      label: (
        <span className="font-medium text-[#1e3a5f] flex items-center gap-2">
          <SafetyCertificateOutlined className="text-[#c9a961]" />
          个税累计预扣详细计算过程
        </span>
      ),
      children: (
        <div className="space-y-4 pt-2">
          <Row gutter={[16, 16]}>
            <Col span={12}>
              <div className="bg-white rounded-lg p-4 border border-amber-100">
                <div className="text-gray-500 text-xs mb-1">累计收入</div>
                <div className="text-xl font-bold text-[#1e3a5f]">
                  ¥{(payrollDetail?.cumulativeIncome ?? 0).toLocaleString()}
                </div>
              </div>
            </Col>
            <Col span={12}>
              <div className="bg-white rounded-lg p-4 border border-amber-100">
                <div className="text-gray-500 text-xs mb-1">累计社保公积金扣除</div>
                <div className="text-xl font-bold text-gray-700">
                  ¥{(payrollDetail?.cumulativeDeduction ?? 0).toLocaleString()}
                </div>
              </div>
            </Col>
            <Col span={12}>
              <div className="bg-white rounded-lg p-4 border border-amber-100">
                <div className="text-gray-500 text-xs mb-1">累计专项附加扣除</div>
                <div className="text-xl font-bold text-green-600">
                  ¥{(payrollDetail?.cumulativeSpecialDeduction ?? 0).toLocaleString()}
                </div>
              </div>
            </Col>
            <Col span={12}>
              <div className="bg-white rounded-lg p-4 border border-amber-100">
                <div className="text-gray-500 text-xs mb-1">累计减除费用 (5000/月)</div>
                <div className="text-xl font-bold text-blue-600">
                  ¥{(payrollDetail?.cumulativeBasicDeduction ?? 0).toLocaleString()}
                </div>
              </div>
            </Col>
          </Row>

          <Divider className="my-3 !border-dashed" />

          <Row gutter={[16, 16]}>
            <Col span={12}>
              <div className="bg-[#1e3a5f] rounded-lg p-4 text-white">
                <div className="text-white/60 text-xs mb-1">累计应纳税所得额</div>
                <div className="text-xl font-bold">
                  ¥{(payrollDetail?.cumulativeTaxableIncome ?? 0).toLocaleString()}
                </div>
              </div>
            </Col>
            <Col span={12}>
              <div className="bg-gradient-to-br from-[#c9a961] to-[#e8d5a3] rounded-lg p-4 text-[#1e3a5f]">
                <div className="text-[#1e3a5f]/70 text-xs mb-1">适用税率 / 速算扣除数</div>
                <div className="text-xl font-bold">
                  {(() => {
                    const income = payrollDetail?.cumulativeTaxableIncome ?? 0;
                    if (income <= 36000) return '3% / 0';
                    if (income <= 144000) return '10% / 2,520';
                    if (income <= 300000) return '20% / 16,920';
                    if (income <= 420000) return '25% / 31,920';
                    if (income <= 660000) return '30% / 52,920';
                    if (income <= 960000) return '35% / 85,920';
                    return '45% / 181,920';
                  })()}
                </div>
              </div>
            </Col>
            <Col span={8}>
              <div className="bg-white rounded-lg p-4 border-2 border-blue-100">
                <div className="text-gray-500 text-xs mb-1">累计应缴税额</div>
                <div className="text-lg font-bold text-[#1e3a5f]">
                  ¥{(payrollDetail?.cumulativeTax ?? 0).toLocaleString()}
                </div>
              </div>
            </Col>
            <Col span={8}>
              <div className="bg-white rounded-lg p-4 border-2 border-green-100">
                <div className="text-gray-500 text-xs mb-1">已预缴税额</div>
                <div className="text-lg font-bold text-green-600">
                  ¥{(payrollDetail?.cumulativePrepaidTax ?? 0).toLocaleString()}
                </div>
              </div>
            </Col>
            <Col span={8}>
              <div className="bg-gradient-to-r from-red-500 to-orange-500 rounded-lg p-4 text-white">
                <div className="text-white/80 text-xs mb-1">本月应缴个税</div>
                <div className="text-lg font-black">
                  ¥{(
                    payrollDetail?.currentTax ??
                    payrollDetail?.deductions?.individualTax ??
                    0
                  ).toLocaleString()}
                </div>
              </div>
            </Col>
          </Row>
        </div>
      ),
    },
  ];

  if (!payslip) {
    return (
      <div className="p-6">
        <Button
          type="text"
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate('/payslip')}
          className="!mb-4"
        >
          返回工资条列表
        </Button>
        <Card className="!rounded-xl !shadow-md">
          <Empty description="工资条不存在" />
        </Card>
      </div>
    );
  }

  const bankCard = payrollDetail?.bankAccount || employee?.bankCard || '';
  const bankName = payrollDetail?.bankName || employee?.bankName || '';
  const empName = payrollDetail?.name || payrollDetail?.employeeName || employee?.name || '-';
  const empNo = payrollDetail?.employeeNo || employee?.employeeNo || payslip?.employeeNo || '-';
  const department = payrollDetail?.department || employee?.department || '-';
  const position = payrollDetail?.position || '-';

  return (
    <div className="p-6 space-y-6 relative">
      {!isVerified && (
        <div
          className={`fixed inset-0 z-50 bg-gradient-to-br from-[#1e3a5f]/95 via-[#1e3a5f]/90 to-[#2a4d7a]/95 backdrop-blur-sm flex items-center justify-center transition-all duration-500 ${
            overlayLeaving ? '-translate-y-full opacity-0' : 'translate-y-0 opacity-100'
          }`}
        >
          <Card
            className={`!w-[420px] !shadow-2xl !rounded-2xl !border-0 transition-transform ${
              verifyShaking ? 'animate-pulse' : ''
            }`}
            style={{
              animation: verifyShaking ? 'shake 0.5s ease-in-out' : undefined,
            }}
          >
            <div className="text-center py-4">
              <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-gradient-to-br from-[#c9a961] to-[#e8d5a3] flex items-center justify-center shadow-lg">
                <LockOutlined className="text-4xl text-white" />
              </div>
              <h2 className="text-xl font-bold text-[#1e3a5f] mb-1">工资条信息安全验证</h2>
              <p className="text-sm text-gray-500 mb-6">
                为保障您的薪资隐私，请输入工号后四位进行验证
              </p>

              <div className="flex justify-center gap-3 mb-4">
                {[0, 1, 2, 3].map((i) => (
                  <Input
                    key={i}
                    ref={(el) => {
                      inputsRef.current[i] = el;
                    }}
                    value={verifyDigits[i]}
                    onChange={(e) => handleDigitChange(i, e.target.value)}
                    onKeyDown={(e) => handleDigitKeyDown(i, e)}
                    maxLength={1}
                    className={`!w-14 !h-14 !text-center !text-2xl !font-bold !rounded-xl ${
                      verifyError
                        ? '!border-red-400 !bg-red-50'
                        : verifyDigits[i]
                        ? '!border-[#c9a961] !bg-amber-50 !ring-2 !ring-[#c9a961]/20'
                        : '!border-gray-200 focus:!border-[#1e3a5f]'
                    }`}
                    style={{ caretColor: 'transparent' }}
                    onFocus={(e) => e.target.select()}
                  />
                ))}
              </div>

              {verifyError && (
                <div className="text-sm text-red-500 mb-3 animate-pulse">
                  <span className="inline-flex items-center gap-1">
                    <span>✗</span>
                    验证失败，请重新输入工号后四位
                  </span>
                </div>
              )}

              <div className="text-xs text-gray-400">
                提示：您的工号为 <span className="font-mono font-bold text-[#1e3a5f]">{empNo}</span>
                ，请输入末尾四位
              </div>
            </div>
          </Card>

          <style>{`
            @keyframes shake {
              0%, 100% { transform: translateX(0); }
              10%, 30%, 50%, 70%, 90% { transform: translateX(-8px); }
              20%, 40%, 60%, 80% { transform: translateX(8px); }
            }
          `}</style>
        </div>
      )}

      <div>
        <Button
          type="text"
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate('/payslip')}
          className="!mb-2 -ml-3"
        >
          返回工资条列表
        </Button>
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-3xl font-bold text-[#1e3a5f] flex items-center gap-3">
                <FileTextOutlined className="text-[#c9a961]" />
                {payslip.month} 工资条
              </h1>
              {stCfg && (
                <Tag color={stCfg.color as any} className="!text-sm !px-4 !py-1 !rounded-full">
                  {stCfg.text}
                </Tag>
              )}
            </div>
            <p className="text-gray-500 text-sm">
              工资条编号：{payslip.id} · 发放日：每月28日
            </p>
          </div>
          <Space>
            <Button icon={<PrinterOutlined />} size="large" onClick={handlePrint}>
              打印工资条
            </Button>
            <Button
              type="primary"
              icon={<DownloadOutlined />}
              size="large"
              className="!bg-gradient-to-r !from-[#1e3a5f] !to-[#2a4d7a]"
              onClick={handleDownloadPDF}
            >
              下载PDF
            </Button>
          </Space>
        </div>
      </div>

      <Card
        className="!rounded-xl !shadow-md !border-0 overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, #fafbfc 0%, #ffffff 100%)',
          border: '1px solid #e5e7eb',
        }}
      >
        <div className="flex items-center justify-between flex-wrap gap-4 px-4 py-3 bg-gradient-to-r from-[#1e3a5f] to-[#2a4d7a] text-white -mx-6 -mt-6 mb-5">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-white/15 backdrop-blur flex items-center justify-center">
              <span className="text-2xl">🏢</span>
            </div>
            <div>
              <div className="text-lg font-bold">创新科技有限公司</div>
              <div className="text-xs text-white/70">Innovation Technology Co., Ltd.</div>
            </div>
          </div>
          <Space size="large" className="text-right">
            <div>
              <div className="text-xs text-white/60">发放月份</div>
              <div className="font-bold text-lg flex items-center gap-1">
                <CalendarOutlined /> {payslip.month}
              </div>
            </div>
            <div>
              <div className="text-xs text-white/60">发薪日</div>
              <div className="font-bold text-lg">{payslip.month}-28</div>
            </div>
            <div>
              <div className="text-xs text-white/60">工资条编号</div>
              <div className="font-mono font-medium">{payslip.id.slice(-10)}</div>
            </div>
          </Space>
        </div>

        <Descriptions column={4} size="middle" className="mb-2">
          <Descriptions.Item label={<span className="flex items-center gap-1"><UserOutlined /> 员工姓名</span>}>
            <span className="font-semibold">{empName}</span>
          </Descriptions.Item>
          <Descriptions.Item label="工号">
            <span className="font-mono">{empNo}</span>
          </Descriptions.Item>
          <Descriptions.Item label="部门">{department}</Descriptions.Item>
          <Descriptions.Item label="岗位">{position}</Descriptions.Item>
        </Descriptions>
      </Card>

      <Row gutter={[20, 20]}>
        <Col xs={24} lg={8}>
          <Card
            className="!rounded-xl !shadow-md !h-full"
            style={{
              borderTop: '4px solid #3b82f6',
              background: 'linear-gradient(180deg, #eff6ff 0%, #ffffff 40%)',
            }}
            title={
              <div className="flex items-center gap-2 font-bold text-[#1e40af]">
                <span className="w-3 h-3 rounded-full bg-blue-500" />
                应发工资区
              </div>
            }
          >
            <Descriptions column={1} size="small" colon={false} className="earnings-section">
              <Descriptions.Item label="底薪">
                <span className="font-medium float-right">
                  ¥{(payrollDetail?.earnings?.baseSalary ?? payrollDetail?.baseSalary ?? 0).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="岗位津贴">
                <span className="font-medium float-right">
                  ¥{(payrollDetail?.earnings?.positionAllowance ?? payrollDetail?.positionAllowance ?? 0).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="工作日加班费">
                <span className="font-medium float-right text-sm">
                  ¥{(payrollDetail?.earnings?.overtimeNormal ?? 0).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="周末加班费">
                <span className="font-medium float-right text-sm">
                  ¥{(payrollDetail?.earnings?.overtimeWeekend ?? 0).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="法定节假日加班费">
                <span className="font-medium float-right text-sm">
                  ¥{(payrollDetail?.earnings?.overtimeHoliday ?? 0).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="全勤奖">
                <span className="font-medium float-right">
                  ¥{(payrollDetail?.earnings?.fullAttendanceBonus ?? 0).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="绩效奖金">
                <span className="font-medium float-right">
                  ¥{(payrollDetail?.earnings?.performanceBonus ?? payrollDetail?.performanceBonus ?? 0).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="其他补贴">
                <span className="font-medium float-right">
                  ¥{(payrollDetail?.otherAllowance ?? 0).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                </span>
              </Descriptions.Item>
            </Descriptions>
            <Divider className="!my-3 !border-blue-100" />
            <div className="flex items-center justify-between bg-blue-50/80 -mx-6 -mb-6 px-6 py-4 rounded-b-xl">
              <span className="font-bold text-[#1e40af]">应发合计</span>
              <span className="text-2xl font-black text-[#1e40af]">
                ¥{gross.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </Card>
        </Col>

        <Col xs={24} lg={8}>
          <Card
            className="!rounded-xl !shadow-md !h-full"
            style={{
              borderTop: '4px solid #ef4444',
              background: 'linear-gradient(180deg, #fef2f2 0%, #ffffff 40%)',
            }}
            title={
              <div className="flex items-center gap-2 font-bold text-[#991b1b]">
                <span className="w-3 h-3 rounded-full bg-red-500" />
                扣除项区
              </div>
            }
          >
            <Descriptions column={1} size="small" colon={false}>
              <Descriptions.Item label="养老保险 (8%)">
                <span className="font-medium float-right text-red-600">
                  -¥{(payrollDetail?.deductions?.pension ?? payrollDetail?.socialPension ?? 0).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="医疗保险 (2%)">
                <span className="font-medium float-right text-red-600">
                  -¥{(payrollDetail?.deductions?.medical ?? payrollDetail?.socialMedical ?? 0).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="失业保险 (0.5%)">
                <span className="font-medium float-right text-red-600">
                  -¥{(payrollDetail?.deductions?.unemployment ?? payrollDetail?.socialUnemployment ?? 0).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                </span>
              </Descriptions.Item>
              <Descriptions.Item label={<span className="font-semibold">社保小计</span>}>
                <span className="font-bold float-right text-red-700">
                  -¥{Math.max(0, ((payrollDetail?.deductions?.socialTotal ?? payrollDetail?.totalSocialHousing ?? 0) - (payrollDetail?.deductions?.housingFund ?? payrollDetail?.housingFund ?? 0))).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="住房公积金 (12%)">
                <span className="font-medium float-right text-red-600">
                  -¥{(payrollDetail?.deductions?.housingFund ?? payrollDetail?.housingFund ?? 0).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="个人所得税">
                <span className="font-medium float-right text-red-600">
                  -¥{(payrollDetail?.deductions?.individualTax ?? payrollDetail?.currentTax ?? 0).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="考勤扣款">
                <span className="font-medium float-right text-red-600">
                  -¥{(payrollDetail?.deductions?.attendanceDeduction ?? payrollDetail?.attendanceDeduction ?? 0).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="其他扣款">
                <span className="font-medium float-right text-red-600">
                  -¥{(payrollDetail?.deductions?.otherDeductions ?? payrollDetail?.otherDeduction ?? 0).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                </span>
              </Descriptions.Item>
            </Descriptions>
            <Divider className="!my-3 !border-red-100" />
            <div className="flex items-center justify-between bg-red-50/80 -mx-6 -mb-6 px-6 py-4 rounded-b-xl">
              <span className="font-bold text-[#991b1b]">扣除合计</span>
              <span className="text-2xl font-black text-[#dc2626]">
                -¥{totalDeductions.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </Card>
        </Col>

        <Col xs={24} lg={8}>
          <Card
            className="!rounded-xl !shadow-xl !h-full"
            style={{
              border: '2px solid #d4af37',
              background: 'linear-gradient(180deg, #fef9e7 0%, #fff9e6 30%, #ffffff 100%)',
              boxShadow: '0 10px 40px -10px rgba(201, 169, 97, 0.3)',
            }}
            title={
              <div className="flex items-center gap-2 font-bold text-[#92701a] text-lg">
                <span className="w-4 h-4 rounded-full bg-gradient-to-br from-[#c9a961] to-[#d4af37] shadow" />
                实发金额区
              </div>
            }
          >
            <div className="text-center py-4 mb-4">
              <div className="text-sm text-[#92701a]/70 mb-2">NET SALARY · 实际到账金额</div>
              <div className="inline-flex items-baseline gap-1 bg-white/70 backdrop-blur px-8 py-5 rounded-2xl border-2 border-[#c9a961]/30 shadow-inner">
                <span className="text-3xl font-bold text-[#c9a961]">¥</span>
                <span className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-br from-[#b8860b] via-[#c9a961] to-[#d4af37] tracking-tight">
                  {net.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="mt-4 text-sm text-gray-500">
                <span className="inline-block px-4 py-1.5 bg-[#c9a961]/10 rounded-full border border-[#c9a961]/20">
                  <span className="font-medium">大写金额：</span>
                  <span className="text-[#92701a] font-semibold">{convertToChineseMoney(net)}</span>
                </span>
              </div>
            </div>

            <Divider className="!my-4 !border-[#c9a961]/20" />

            <div className="space-y-4">
              <div className="flex items-center gap-3 p-4 bg-white/60 rounded-xl border border-[#c9a961]/10">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#c9a961]/20 to-[#d4af37]/20 flex items-center justify-center flex-shrink-0">
                  <BankOutlined className="text-xl text-[#c9a961]" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs text-gray-500 mb-0.5">开户银行</div>
                  <div className="font-semibold text-gray-800 truncate">{bankName || '-'}</div>
                </div>
              </div>
              <div className="flex items-center gap-3 p-4 bg-white/60 rounded-xl border border-[#c9a961]/10">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#c9a961]/20 to-[#d4af37]/20 flex items-center justify-center flex-shrink-0">
                  <span className="text-xl">💳</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs text-gray-500 mb-0.5">银行卡号</div>
                  <div className="font-mono font-semibold text-gray-800 tracking-wider">
                    {bankCard ? maskBankAccount(bankCard) : '-'}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 -mx-6 -mb-6 px-6 py-4 bg-gradient-to-r from-[#c9a961]/10 via-[#d4af37]/5 to-[#c9a961]/10 rounded-b-xl border-t border-[#c9a961]/20">
              <div className="flex items-center justify-between">
                <div className="text-xs text-gray-500">
                  计算公式：应发合计 - 扣除合计 = 实发金额
                </div>
                <Tooltip title="已审核">
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#92701a] bg-white px-3 py-1 rounded-full border border-[#c9a961]/30">
                    <CheckCircleOutlined /> 财务已复核
                  </span>
                </Tooltip>
              </div>
            </div>
          </Card>
        </Col>
      </Row>

      {!isHR && (
        <Card
          className="!rounded-xl !shadow-md !border-0"
          title={
            <div className="flex items-center gap-2 font-semibold text-[#1e3a5f]">
              <span>📝</span> 工资条确认操作
            </div>
          }
        >
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
            <div className="flex-1 text-sm text-gray-500 bg-gray-50 p-4 rounded-xl">
              <RiseOutlined className="text-[#c9a961] mr-2" />
              请仔细核对上述工资明细各项数据，包括应发项目、扣除项目及实发金额。如无异议，请点击确认签收；如有疑问，请及时反馈。
            </div>
            <Space direction="vertical" className="!w-full sm:!w-auto sm:flex-row">
              <Button
                type="primary"
                size="large"
                icon={<CheckCircleOutlined />}
                disabled={payslip.status === 'confirmed' || payslip.status === 'questioned'}
                className="!h-12 !px-8 !bg-green-600 hover:!bg-green-700 !text-base !font-semibold w-full sm:w-auto"
                onClick={handleConfirmPayslip}
              >
                {payslip.status === 'confirmed' ? '✓ 已确认签收' : '确认工资无误'}
              </Button>
              <Button
                size="large"
                icon={<QuestionCircleOutlined />}
                className="!h-12 !px-8 !text-orange-600 !border-orange-300 hover:!border-orange-500 hover:!bg-orange-50 !text-base !font-semibold w-full sm:w-auto"
                onClick={handleOpenQuestion}
              >
                存在疑问，需要反馈
              </Button>
            </Space>
          </div>
        </Card>
      )}

      {isHR && (payslip.questions?.length ?? 0) > 0 && (
        <Card
          className="!rounded-xl !shadow-md !border-0"
          title={
            <div className="flex items-center gap-2 font-semibold text-[#1e3a5f]">
              <QuestionCircleOutlined className="text-orange-500" />
              员工疑问列表
              <Tag color="orange" className="ml-2">
                {payslip.questions?.length} 条
              </Tag>
            </div>
          }
        >
          <List
            itemLayout="vertical"
            dataSource={payslip.questions || []}
            renderItem={(item: PayslipQuestion) => (
              <List.Item key={item.id}>
                <div className="w-full">
                  <div className="flex items-start gap-3 mb-3">
                    <Avatar
                      className="!bg-gradient-to-br !from-[#1e3a5f] !to-[#2a4d7a]"
                      icon={<UserOutlined />}
                    />
                    <div className="flex-1 bg-gray-50 rounded-xl p-4">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-gray-800">{empName}</span>
                        <span className="text-xs text-gray-400">
                          {dayjs(item.questionTime).format('YYYY-MM-DD HH:mm')}
                        </span>
                      </div>
                      <p className="text-gray-700 m-0">{item.question}</p>
                    </div>
                  </div>
                  {item.reply ? (
                    <div className="flex items-start gap-3 ml-8">
                      <Avatar className="!bg-gradient-to-br !from-[#c9a961] !to-[#d4af37]" icon={<UserOutlined />} />
                      <div className="flex-1 bg-blue-50 rounded-xl p-4 border border-blue-100">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-semibold text-[#1e40af]">
                            {item.replier || 'HR'}
                            <Tag color="cyan" className="ml-2">已回复</Tag>
                          </span>
                          <span className="text-xs text-gray-400">
                            {dayjs(item.replyTime).format('YYYY-MM-DD HH:mm')}
                          </span>
                        </div>
                        <p className="text-gray-700 m-0">{item.reply}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="ml-8 space-y-2">
                      <TextArea
                        rows={2}
                        placeholder="请输入回复内容..."
                        value={replyInputs[item.id] || ''}
                        onChange={(e) =>
                          setReplyInputs({ ...replyInputs, [item.id]: e.target.value })
                        }
                      />
                      <div className="text-right">
                        <Button
                          type="primary"
                          icon={<SendOutlined />}
                          className="!bg-[#1e40af]"
                          onClick={() => handleSendReply(item.id)}
                        >
                          发送回复
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </List.Item>
            )}
          />
        </Card>
      )}

      {isHR && (
        <Card
          className="!rounded-xl !shadow-md !border-0"
          title={
            <div className="flex items-center gap-2 font-semibold text-[#1e3a5f]">
              <span>ℹ️</span> 确认状态信息
            </div>
          }
        >
          <Descriptions column={3} size="middle">
            <Descriptions.Item label="当前状态">
              {stCfg && <Tag color={stCfg.color as any}>{stCfg.text}</Tag>}
            </Descriptions.Item>
            <Descriptions.Item label="阅读时间">
              {payslip.readTime || payslip.viewedAt
                ? dayjs(payslip.readTime || payslip.viewedAt).format('YYYY-MM-DD HH:mm')
                : '-'}
            </Descriptions.Item>
            <Descriptions.Item label="确认时间">
              {payslip.confirmTime || payslip.confirmedAt
                ? dayjs(payslip.confirmTime || payslip.confirmedAt).format('YYYY-MM-DD HH:mm')
                : '-'}
            </Descriptions.Item>
          </Descriptions>
        </Card>
      )}

      <Card className="!rounded-xl !shadow-md !border-0">
        <Collapse
          items={taxItems}
          defaultActiveKey={['1']}
          ghost
          className="!border-0"
        />
      </Card>

      <Modal
        title={
          <div className="flex items-center gap-2">
            <CheckCircleOutlined className="text-green-500" />
            <span className="font-semibold">确认工资条签收</span>
          </div>
        }
        open={confirmModalOpen}
        onOk={doConfirm}
        onCancel={() => setConfirmModalOpen(false)}
        okText="确认无误，签收"
        cancelText="再看看"
        okButtonProps={{ className: '!bg-green-600 hover:!bg-green-700' }}
        width={480}
      >
        <div className="space-y-4">
          <div className="bg-green-50 border border-green-200 rounded-xl p-4">
            <div className="flex items-start gap-3">
              <CheckCircleOutlined className="text-green-500 text-xl mt-0.5" />
              <div>
                <div className="font-semibold text-green-800 mb-1">请再次确认以下内容：</div>
                <ul className="text-sm text-green-700 space-y-1 list-disc pl-5">
                  <li>应发工资明细项目及金额均正确无误</li>
                  <li>各项扣款（社保、公积金、个税等）计算正确</li>
                  <li>实发金额 <span className="font-bold text-[#c9a961]">¥{net.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}</span> 确认无误</li>
                </ul>
              </div>
            </div>
          </div>
          <p className="text-sm text-gray-500 text-center">
            <span className="text-red-500">⚠️</span>
            确认后将无法修改，如有疑问请先联系HR反馈
          </p>
        </div>
      </Modal>

      <Modal
        title={
          <div className="flex items-center gap-2">
            <QuestionCircleOutlined className="text-orange-500" />
            <span className="font-semibold">工资条疑问反馈</span>
          </div>
        }
        open={questionModalOpen}
        onOk={handleSubmitQuestion}
        onCancel={() => setQuestionModalOpen(false)}
        okText="提交反馈"
        cancelText="取消"
        okButtonProps={{ className: '!bg-orange-500 hover:!bg-orange-600' }}
        width={520}
      >
        <div className="mb-4 text-sm text-gray-500 bg-orange-50 p-4 rounded-xl">
          请详细描述您对 <span className="font-semibold text-orange-600">{payslip.month}</span> 工资条的疑问，HR团队将在1-2个工作日内回复您。
        </div>
        <Form form={questionForm} layout="vertical">
          <Form.Item
            label="疑问内容"
            name="question"
            rules={[{ required: true, message: '请输入疑问内容' }, { min: 5, message: '疑问内容至少5个字' }]}
          >
            <TextArea
              rows={5}
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="请详细描述您的疑问，例如：加班费计算有误、考勤扣款不清楚、社保基数不对等..."
              showCount
              maxLength={500}
            />
          </Form.Item>
          <Form.Item label="上传相关截图（可选）">
            <Button icon={<UploadOutlined />} className="w-full !h-12">
              点击上传相关凭证或截图
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
