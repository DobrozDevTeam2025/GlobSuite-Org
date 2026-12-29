from django.urls import path
from .views import (
    PermissionListView, RoleListCreateView, RoleDetailView,
    ChildUsersListView, ManageUserModulesView, ManageUserRolesView
)

urlpatterns = [
    path('permissions/', PermissionListView.as_view(), name='permission_list'),
    path('child-users/', ChildUsersListView.as_view(), name='child_users_list'),
    path('child-users/<int:user_id>/modules/', ManageUserModulesView.as_view(), name='manage_user_modules'),
    path('child-users/<int:user_id>/roles/', ManageUserRolesView.as_view(), name='manage_user_roles'),
    path('', RoleListCreateView.as_view(), name='role_list_create'),
    path('<int:id>/', RoleDetailView.as_view(), name='role_detail'),
]

