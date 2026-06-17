import { RouterProvider } from 'react-router-dom';
import { ConfigProvider, App as AntdApp, theme } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import router from '@/router';

const PRIMARY_COLOR = '#1e3a5f';

export default function App() {
  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        algorithm: theme.defaultAlgorithm,
        token: {
          colorPrimary: PRIMARY_COLOR,
          colorInfo: PRIMARY_COLOR,
          colorLink: PRIMARY_COLOR,
          colorLinkActive: '#335c90',
          colorLinkHover: '#335c90',
          borderRadius: 8,
          fontFamily:
            '"Noto Sans SC", Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
        },
        components: {
          Layout: {
            headerBg: '#ffffff',
            siderBg: '#ffffff',
            bodyBg: '#f8f9fb',
          },
          Menu: {
            itemBg: 'transparent',
            itemSelectedBg: 'rgba(30,58,95,0.08)',
            itemSelectedColor: PRIMARY_COLOR,
            itemHoverBg: 'rgba(30,58,95,0.04)',
            itemActiveBg: 'rgba(30,58,95,0.08)',
          },
          Button: {
            colorPrimary: PRIMARY_COLOR,
            algorithm: true,
          },
          Tabs: {
            itemSelectedColor: PRIMARY_COLOR,
            inkBarColor: PRIMARY_COLOR,
            itemHoverColor: '#335c90',
          },
          Card: {
            headerBg: '#ffffff',
          },
        },
      }}
    >
      <AntdApp>
        <RouterProvider router={router} />
      </AntdApp>
    </ConfigProvider>
  );
}
