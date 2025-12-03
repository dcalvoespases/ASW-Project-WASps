from rest_framework import serializers

class ErrorSerializer(serializers.Serializer):
    message = serializers.CharField(help_text="Error message detailing what went wrong.")

class ValidationErrorSerializer(serializers.Serializer):
    detail = serializers.DictField(
        child=serializers.ListField(child=serializers.CharField()),
        help_text="Validation errors by field."
    )
