# communities/api.py
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated, IsAuthenticatedOrReadOnly
from django.shortcuts import get_object_or_404
from .models import Community
from .serializers import CommunitySerializer

@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticatedOrReadOnly])
def community_list_create(request):
    """
    GET: Lista comunidades
    POST: Crea nueva comunidad (multipart/form-data soportado nativamente por DRF)
    """
    if request.method == 'GET':
        # Puedes implementar aquí los filtros de sort/scope igual que en tu views.py original
        qs = Community.objects.all()
        serializer = CommunitySerializer(qs, many=True, context={'request': request})
        return Response(serializer.data)

    elif request.method == 'POST':
        serializer = CommunitySerializer(data=request.data, context={'request': request})
        if serializer.is_valid():
            # Asignar owner automáticamente
            serializer.save(owner=request.user, subscribers=[request.user])
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET', 'PUT', 'DELETE'])
@permission_classes([IsAuthenticatedOrReadOnly])
def community_detail(request, slug):
    community = get_object_or_404(Community, slug=slug)

    if request.method == 'GET':
        serializer = CommunitySerializer(community, context={'request': request})
        return Response(serializer.data)

    # Para PUT y DELETE verificamos que sea el owner
    if request.user != community.owner:
        return Response({'detail': 'No tienes permiso para editar esto.'}, status=status.HTTP_403_FORBIDDEN)

    if request.method == 'PUT':
        # partial=True permite actualizar solo algunos campos (como solo el banner)
        serializer = CommunitySerializer(community, data=request.data, partial=True, context={'request': request})
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    elif request.method == 'DELETE':
        community.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

@api_view(['POST', 'DELETE'])
@permission_classes([IsAuthenticated])
def community_subscribe(request, slug):
    community = get_object_or_404(Community, slug=slug)
    
    if request.method == 'POST':
        community.subscribers.add(request.user)
        return Response({'status': 'subscribed'}, status=status.HTTP_200_OK)
    
    elif request.method == 'DELETE':
        community.subscribers.remove(request.user)
        return Response({'status': 'unsubscribed'}, status=status.HTTP_200_OK)