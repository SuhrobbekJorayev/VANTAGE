import { Navigate, Route, Routes } from 'react-router-dom'

import { RequireAdmin, RequireSuperuser } from './auth/RequireAdmin'
import { RequireAuth } from './auth/RequireAuth'
import { AdminLayout } from './components/AdminLayout'
import { AppLayout } from './components/AppLayout'
import { SubscriptionProvider } from './subscription/SubscriptionContext'
import { AdminAdminsPage } from './pages/admin/AdminAdminsPage'
import { AdminOverviewPage } from './pages/admin/AdminOverviewPage'
import { AdminQuestionFormPage } from './pages/admin/AdminQuestionFormPage'
import { AdminQuestionsPage } from './pages/admin/AdminQuestionsPage'
import { AdminSubjectsPage } from './pages/admin/AdminSubjectsPage'
import { AdminSubscriptionsPage } from './pages/admin/AdminSubscriptionsPage'
import { AdminTestCreatePage } from './pages/admin/AdminTestCreatePage'
import { AdminTestEditPage } from './pages/admin/AdminTestEditPage'
import { AdminTestsPage } from './pages/admin/AdminTestsPage'
import { AdminUserDetailPage } from './pages/admin/AdminUserDetailPage'
import { AdminUsersPage } from './pages/admin/AdminUsersPage'
import { AttemptPage } from './pages/AttemptPage'
import { DashboardPage } from './pages/DashboardPage'
import { HistoryPage } from './pages/HistoryPage'
import { LoginPage } from './pages/LoginPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { ResultPage } from './pages/ResultPage'
import { SubjectsPage } from './pages/SubjectsPage'
import { SubscriptionPage } from './pages/SubscriptionPage'
import { TestIntroPage } from './pages/TestIntroPage'
import { TestsPage } from './pages/TestsPage'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route
        element={
          <RequireAuth>
            <SubscriptionProvider>
              <AppLayout />
            </SubscriptionProvider>
          </RequireAuth>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="catalog/:mode" element={<SubjectsPage />} />
        <Route path="catalog/:mode/subjects/:subjectId" element={<TestsPage />} />
        <Route path="catalog/:mode/tests/:testId" element={<TestIntroPage />} />
        <Route path="attempts/:attemptId" element={<AttemptPage />} />
        <Route path="results/:attemptId" element={<ResultPage />} />
        <Route path="history" element={<HistoryPage />} />
        <Route path="subscription" element={<SubscriptionPage />} />
        <Route path="dashboard" element={<Navigate to="/" replace />} />

        <Route path="admin" element={<RequireAdmin><AdminLayout /></RequireAdmin>}>
          <Route index element={<AdminOverviewPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="users/:id" element={<AdminUserDetailPage />} />
          <Route path="subscriptions" element={<AdminSubscriptionsPage />} />
          <Route path="subjects" element={<AdminSubjectsPage />} />
          <Route path="tests" element={<AdminTestsPage />} />
          <Route path="tests/new" element={<AdminTestCreatePage />} />
          <Route path="tests/:id" element={<AdminTestEditPage />} />
          <Route path="questions" element={<AdminQuestionsPage />} />
          <Route path="questions/new" element={<AdminQuestionFormPage />} />
          <Route path="questions/:id" element={<AdminQuestionFormPage />} />
          <Route
            path="admins"
            element={
              <RequireSuperuser>
                <AdminAdminsPage />
              </RequireSuperuser>
            }
          />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
