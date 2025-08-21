from django.urls import path
from . import views

urlpatterns = [
    path('', lambda request: views.render(request, 'blog/index.html'), name='blog-ui'),
    path('register/', views.RegisterView.as_view(), name='register'),
    path('login/', views.LoginView.as_view(), name='login'),
    path('posts/', views.BlogPostListCreateView.as_view(), name='post-list-create'),
    path('posts/<int:pk>/', views.BlogPostRetrieveUpdateDestroyView.as_view(), name='post-detail'),
    path('comments/', views.CommentListCreateView.as_view(), name='comment-list-create'),
    path('comments/<int:pk>/', views.CommentRetrieveUpdateDestroyView.as_view(), name='comment-detail'),
]
