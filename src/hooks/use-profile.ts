// React Query bindings for the user's profile and preferences.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getProfile, updateProfile, type ProfilePatchInput } from "@/services/profile.service";

export const profileKeys = {
  all: ["profile"] as const,
};

export function useProfile() {
  return useQuery({
    queryKey: profileKeys.all,
    queryFn: () => getProfile(),
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: ProfilePatchInput) => updateProfile({ data: patch }),
    onSuccess: (profile) => {
      qc.setQueryData(profileKeys.all, profile);
    },
  });
}
