from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APITestCase
from rest_framework import status

from posts.models import Post
from communities.models import Community
from comments.models import Comment


User = get_user_model()


class CommentsApiTests(APITestCase):
    def setUp(self):
        # users
        self.user = User.objects.create_user(username='alice', email='alice@example.com', password='pass')
        self.other = User.objects.create_user(username='bob', email='bob@example.com', password='pass')

        # communities
        self.comm_a = Community.objects.create(name='comm_a')
        self.comm_b = Community.objects.create(name='comm_b')

        # posts
        self.post_a = Post.objects.create(user=self.other, community=self.comm_a, title='Post A')
        self.post_b = Post.objects.create(user=self.other, community=self.comm_b, title='Post B')

        # comments
        self.comment_a1 = Comment.objects.create(post=self.post_a, user=self.other, content='Hello from A')
        self.comment_a2 = Comment.objects.create(post=self.post_a, user=self.other, content='Another A comment')
        self.comment_b1 = Comment.objects.create(post=self.post_b, user=self.other, content='Hello from B')

    def test_get_all_comments_requires_auth(self):
        url = '/api/comments/'
        resp = self.client.get(url)
        # Some auth backends return 401, others 403 (SessionAuthentication + CSRF)
        self.assertIn(resp.status_code, (status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN))

    def test_invalid_sort_returns_400(self):
        self.client.force_authenticate(user=self.user)
        resp = self.client.get('/api/comments/?sort=invalid')
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)

    def test_invalid_subscribed_param_returns_400(self):
        self.client.force_authenticate(user=self.user)
        resp = self.client.get('/api/comments/?subscribed=maybe')
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)

    def test_search_filters_comments(self):
        self.client.force_authenticate(user=self.user)
        resp = self.client.get('/api/comments/?search=Hello')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        # Use resp.data (DRF TestResponse) to handle pagination dicts
        if isinstance(resp.data, dict) and 'results' in resp.data:
            results = resp.data['results']
        else:
            results = resp.data
        contents = [c['content'] for c in results]
        self.assertIn('Hello from A', contents)
        self.assertIn('Hello from B', contents)

        resp2 = self.client.get('/api/comments/?search=Another')
        self.assertEqual(resp2.status_code, status.HTTP_200_OK)
        if isinstance(resp2.data, dict) and 'results' in resp2.data:
            results2 = resp2.data['results']
        else:
            results2 = resp2.data
        contents2 = [c['content'] for c in results2]
        self.assertIn('Another A comment', contents2)

    def test_subscribed_filter_returns_only_user_subscribed(self):
        # subscribe user to comm_a only
        self.comm_a.subscribers.add(self.user)
        self.client.force_authenticate(user=self.user)
        resp = self.client.get('/api/comments/?subscribed=true')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        if isinstance(resp.data, dict) and 'results' in resp.data:
            results = resp.data['results']
        else:
            results = resp.data
        contents = [c['content'] for c in results]
        self.assertIn('Hello from A', contents)
        self.assertNotIn('Hello from B', contents)

    def test_pagination_limit_and_page(self):
        # create a few more comments in post_a
        for i in range(5):
            Comment.objects.create(post=self.post_a, user=self.other, content=f'pag{ i }')

        self.client.force_authenticate(user=self.user)
        resp = self.client.get('/api/comments/?limit=2&page=2')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        data = resp.json()
        self.assertEqual(len(data), 2)

    def test_reply_creation_via_parent(self):
        parent = self.comment_a1
        self.client.force_authenticate(user=self.user)
        resp = self.client.post('/api/comments/', {'content': 'a reply', 'parent': parent.id}, format='json')
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        body = resp.json()
        self.assertEqual(body.get('parent'), parent.id)

    def test_upvote_downvote_save_toggle(self):
        comment = self.comment_a1
        self.client.force_authenticate(user=self.user)

        # upvote
        r = self.client.post(f'/api/comments/{comment.id}/upvote/')
        self.assertEqual(r.status_code, status.HTTP_200_OK)
        self.assertEqual(comment.upvotes.filter(id=self.user.id).count(), 1)

        # upvote again toggles off
        r2 = self.client.post(f'/api/comments/{comment.id}/upvote/')
        self.assertEqual(r2.status_code, status.HTTP_200_OK)
        self.assertEqual(comment.upvotes.filter(id=self.user.id).count(), 0)

        # downvote
        r3 = self.client.post(f'/api/comments/{comment.id}/downvote/')
        self.assertEqual(r3.status_code, status.HTTP_200_OK)
        self.assertEqual(comment.downvotes.filter(id=self.user.id).count(), 1)

        # save
        r4 = self.client.post(f'/api/comments/{comment.id}/save/')
        self.assertEqual(r4.status_code, status.HTTP_200_OK)
        self.assertEqual(comment.saved_by.filter(id=self.user.id).count(), 1)

    def test_sorting_newest_oldest_most_commented_best(self):
        # newest/oldest: create one older comment
        import datetime
        older = Comment.objects.create(post=self.post_a, user=self.other, content='older')
        # Force created_at order by updating timestamp (if DB supports tests may ignore)

        self.client.force_authenticate(user=self.user)
        r_newest = self.client.get('/api/comments/?sort=newest')
        self.assertEqual(r_newest.status_code, status.HTTP_200_OK)

        r_oldest = self.client.get('/api/comments/?sort=oldest')
        self.assertEqual(r_oldest.status_code, status.HTTP_200_OK)

        # most_commented: make comment_a1 have replies
        reply1 = Comment.objects.create(post=self.post_a, user=self.other, parent=self.comment_a1, content='r1')
        reply2 = Comment.objects.create(post=self.post_a, user=self.other, parent=self.comment_a1, content='r2')

        r_most = self.client.get('/api/comments/?sort=most_commented')
        self.assertEqual(r_most.status_code, status.HTTP_200_OK)
        if isinstance(r_most.data, dict) and 'results' in r_most.data:
            data = r_most.data['results']
        else:
            data = r_most.data
        # The topmost item should be the comment with replies (comment_a1)
        self.assertTrue(len(data) > 0)
        self.assertEqual(data[0]['id'], self.comment_a1.id)

        # best: upvote comment_b1 to be top
        self.comment_b1.upvotes.add(self.user)
        r_best = self.client.get('/api/comments/?sort=best')
        self.assertEqual(r_best.status_code, status.HTTP_200_OK)
