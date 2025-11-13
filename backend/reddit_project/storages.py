# reddit_project/storages.py
from storages.backends.s3boto3 import S3Boto3Storage
from django.conf import settings


class MediaRootS3Boto3Storage(S3Boto3Storage):
    location = "media"
    file_overwrite = False

class AvatarsStorage(MediaRootS3Boto3Storage):
    location = "media/avatars"

class BannersStorage(MediaRootS3Boto3Storage):
    location = "media/banners"

class PostsImageStorage(MediaRootS3Boto3Storage):
    location = "media/images"