import { RouterProvider } from 'react-router'
import { router } from './router'
import { ThemeProvider } from './store/ThemeProvider'

export function App() {
  return (
    <ThemeProvider>
      <RouterProvider router={router} />
    </ThemeProvider>
  )
}
