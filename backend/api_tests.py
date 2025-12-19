from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from accounts.models import CustomUser
from posts.models import Post
from communities.models import Community
import secrets

class APITests(APITestCase):
    def setUp(self):
        # Create user and api key
        self.user = CustomUser.objects.create_user(email='test@example.com', password='password123', username='testuser')
        self.user.api_key = secrets.token_urlsafe(32)
        self.user.save()
        
        self.client.credentials(HTTP_AUTHORIZATION='Api-Key ' + self.user.api_key)
        
        # Create community
        self.community = Community.objects.create(name='test_community', display_name='Test Community')
        
        # Create post
        self.post = Post.objects.create(
            title='Test Post',
            body='This is a test post',
            user=self.user,
            community=self.community
        )

    def test_get_posts(self):
        url = reverse('api_post_list_create')
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data['results']), 1)

    def test_create_post(self):
        url = reverse('api_post_list_create')
        data = {
            'title': 'New Post',
            'community': self.community.id,
            'body': 'New post body'
        }
        response = self.client.post(url, data)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Post.objects.count(), 2)

    def test_create_post_no_auth(self):
        self.client.credentials() # Clear auth
        url = reverse('api_post_list_create')
        data = {'title': 'Fail Post', 'community': self.community.id}
        response = self.client.post(url, data)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_vote_post(self):
        url = reverse('api_post_vote', args=[self.post.id, 'upvote'])
        response = self.client.post(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(self.post.total_votes(), 1)
        
        # Toggle off
        response = self.client.post(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(self.post.total_votes(), 0)

    def test_create_comment(self):
        url = reverse('api_post_comments', args=[self.post.id])
        data = {'content': 'Test comment'}
        response = self.client.post(url, data)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(self.post.comments.count(), 1)
