import { RouterProvider } from 'react-router'
import { ToastProvider } from './components/ui/Toast'
import { router } from './router'
import { ThemeProvider } from './store/ThemeProvider'

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </ThemeProvider>
  )
}
