from django.urls import path
from .views import RegisterView, LoginView,LogoutView,TestProtectedView,MyActivityView,AllActivityView,VerifyOtpView,ResendOtpView,ConfirmLoginView, AskRAGView, SaveCollegeViewView, RecentCollegesView

urlpatterns = [
    path('register/', RegisterView.as_view()),
    path("login/", LoginView.as_view()),
    path("confirm-login/", ConfirmLoginView.as_view()),
    path('logout/', LogoutView.as_view()),
    path('test/', TestProtectedView.as_view()),
    path("verify-otp/", VerifyOtpView.as_view(), name="verify-otp"),
    path('my-activity/', MyActivityView.as_view()),
    path('all-activity/', AllActivityView.as_view()),
    path("resend-otp/", ResendOtpView.as_view()),
    path('ask-rag/', AskRAGView.as_view(), name='ask-rag'),
    path('save-college-view/', SaveCollegeViewView.as_view(), name='save-college-view'),
    path('recent-colleges/', RecentCollegesView.as_view(), name='recent-colleges'),
]
