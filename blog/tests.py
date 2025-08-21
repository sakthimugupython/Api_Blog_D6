from django.test import TestCase

from rest_framework.test import APITestCase, APIClient
from django.urls import reverse
from django.contrib.auth.models import User
from .models import BlogPost, Comment

class BlogAPITestCase(APITestCase):
    def setUp(self):
        self.register_url = reverse('register')
        self.login_url = reverse('login')
        self.posts_url = reverse('post-list-create')
        self.comments_url = reverse('comment-list-create')
        self.user_data = {
            'username': 'testuser',
            'password': 'testpass123',
            'email': 'testuser@example.com'
        }
        self.client = APIClient()

    def test_registration(self):
        response = self.client.post(self.register_url, self.user_data, format='json')
        self.assertEqual(response.status_code, 201)
        self.assertIn('token', response.data)

    def test_login(self):
        self.client.post(self.register_url, self.user_data, format='json')
        login_data = {'username': self.user_data['username'], 'password': self.user_data['password']}
        response = self.client.post(self.login_url, login_data, format='json')
        self.assertEqual(response.status_code, 200)
        self.assertIn('token', response.data)
        self.token = response.data['token']

    def authenticate(self):
        self.client.post(self.register_url, self.user_data, format='json')
        login_data = {'username': self.user_data['username'], 'password': self.user_data['password']}
        response = self.client.post(self.login_url, login_data, format='json')
        token = response.data['token']
        self.client.credentials(HTTP_AUTHORIZATION='Token ' + token)

    def test_create_post(self):
        self.authenticate()
        post_data = {'title': 'Test Post', 'content': 'Post content'}
        response = self.client.post(self.posts_url, post_data, format='json')
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data['title'], 'Test Post')

    def test_get_posts(self):
        self.authenticate()
        post_data = {'title': 'Test Post', 'content': 'Post content'}
        self.client.post(self.posts_url, post_data, format='json')
        response = self.client.get(self.posts_url)
        self.assertEqual(response.status_code, 200)
        self.assertGreaterEqual(len(response.data), 1)

    def test_create_comment(self):
        self.authenticate()
        post_data = {'title': 'Test Post', 'content': 'Post content'}
        post_resp = self.client.post(self.posts_url, post_data, format='json')
        post_id = post_resp.data['id']
        comment_data = {'post': post_id, 'content': 'Nice post!'}
        response = self.client.post(self.comments_url, comment_data, format='json')
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data['content'], 'Nice post!')

    def test_get_comments(self):
        self.authenticate()
        post_data = {'title': 'Test Post', 'content': 'Post content'}
        post_resp = self.client.post(self.posts_url, post_data, format='json')
        post_id = post_resp.data['id']
        comment_data = {'post': post_id, 'content': 'Nice post!'}
        self.client.post(self.comments_url, comment_data, format='json')
        response = self.client.get(self.comments_url)
        self.assertEqual(response.status_code, 200)
        self.assertGreaterEqual(len(response.data), 1)
