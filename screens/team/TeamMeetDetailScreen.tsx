import React, { useState, ReactNode, memo } from "react";
import {
  View,
  StyleSheet,
  Pressable,
  Linking,
  ActivityIndicator,
  Alert,
  TextInput,
  Modal,
  Dimensions,
  Platform,
  ScrollView,
  ScrollViewProps,
  StyleProp,
  ViewStyle,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Image } from "expo-image";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { Feather } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/hooks/useTheme";
import { useScreenInsets } from "@/hooks/useScreenInsets";
import { useTeamEvent, useAthleteRsvps, useSubmitAthleteRsvp } from "@/hooks/useTeamApi";
import { useTeamAuthStore } from "@/stores/teamAuthStore";
import { teamApiClient } from "@/services/teamApi";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { Spacing, BorderRadius } from "@/constants/theme";
import { formatDate, getDayOfMonth, getMonthAbbrev, isSameDay } from "@/utils/date";
import type { TeamStackParamList } from "@/navigation/TeamNavigator";
import type { RsvpStatus, EventPhoto } from "@/types/teamApi";

type RouteParams = RouteProp<TeamStackParamList, "TeamMeetDetail">;

interface ContentScrollWrapperProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
}

const ContentScrollWrapper = memo(function ContentScrollWrapper({ 
  children, 
  style, 
  contentContainerStyle 
}: ContentScrollWrapperProps) {
  if (Platform.OS === "web") {
    return (
      <ScrollView
        style={style}
        contentContainerStyle={contentContainerStyle}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
    );
  }

  return (
    <KeyboardAwareScrollView
      style={style}
      contentContainerStyle={contentContainerStyle}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </KeyboardAwareScrollView>
  );
});

export default function TeamMeetDetailScreen() {
  const { theme, isDark } = useTheme();
  const { paddingTop, paddingBottom } = useScreenInsets();
  const safeAreaInsets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<TeamStackParamList>>();
  const route = useRoute<RouteParams>();
  const queryClient = useQueryClient();

  const eventId = route.params?.eventId ?? 0;
  const { data: event, isLoading, error } = useTeamEvent(eventId);
  const { data: athleteRsvps, isLoading: rsvpsLoading } = useAthleteRsvps(eventId);
  const rsvpMutation = useSubmitAthleteRsvp(eventId);
  const { member, athletes: myAthletes } = useTeamAuthStore();

  const [pendingRsvps, setPendingRsvps] = useState<Record<number, boolean>>({});
  const [photoCaption, setPhotoCaption] = useState("");
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<EventPhoto | null>(null);

  const { data: eventPhotosData, isLoading: photosLoading } = useQuery({
    queryKey: ["event-photos", eventId],
    queryFn: async () => {
      const result = await teamApiClient.getEventPhotos(eventId);
      console.log("[PhotosDebug] Raw API response:", JSON.stringify(result));
      return result;
    },
    enabled: !!eventId,
  });

  const eventPhotos = eventPhotosData?.photos ?? [];
  console.log("[PhotosDebug] Event photos count:", eventPhotos.length);
  console.log("[PhotosDebug] Photo statuses:", eventPhotos.map(p => p.status));
  const approvedPhotos = eventPhotos.filter((p) => p.status === "approved");
  console.log("[PhotosDebug] Approved photos count:", approvedPhotos.length);

  const uploadPhotoMutation = useMutation({
    mutationFn: async ({ photoUri, caption }: { photoUri: string; caption?: string }) => {
      return teamApiClient.uploadEventPhoto(eventId, photoUri, caption);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["event-photos", eventId] });
      setPhotoCaption("");
      Alert.alert(
        "Photo Submitted",
        "Your photo has been submitted and is pending approval."
      );
    },
    onError: (error) => {
      Alert.alert(
        "Upload Failed",
        error instanceof Error ? error.message : "Please try again."
      );
    },
  });

  const memberRsvpMutation = useMutation({
    mutationFn: (status: RsvpStatus) =>
      teamApiClient.memberRsvpToEvent(eventId, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["team-event", eventId] });
      queryClient.invalidateQueries({ queryKey: ["team-events"] });
    },
    onError: (error) => {
      Alert.alert("RSVP Failed", error instanceof Error ? error.message : "Please try again.");
    },
  });

  const isMultiDay = event?.startDate && event?.endDate && !isSameDay(event.startDate, event.endDate);

  const safeAthletes = myAthletes || [];
  const athleteRsvpsWithNames = safeAthletes.map((athlete) => {
    const rsvp = athleteRsvps?.find((r) => r.athleteId === athlete.id);
    return {
      athleteId: athlete.id,
      athleteName: `${athlete.firstName} ${athlete.lastName}`,
      status: rsvp?.status || null,
      notes: rsvp?.notes || null,
    };
  });

  const yesCount = athleteRsvpsWithNames.filter(r => r.status === "yes").length;

  const yesAthleteIds = new Set(
    athleteRsvpsWithNames
      .filter((r) => r.status === "yes")
      .map((r) => r.athleteId)
  );

  const athletesWithYesRsvp = safeAthletes.filter((a) => yesAthleteIds.has(a.id));

  const myAthleteLevelIds = new Set(athletesWithYesRsvp.map((a) => a.levelId).filter(Boolean));
  const myAthleteLevelNames = new Set(athletesWithYesRsvp.map((a) => a.levelName || a.level).filter(Boolean));
  const myAthleteIds = new Set(athletesWithYesRsvp.map((a) => a.id));

  const isLevelHighlighted = (schedule: { levelId: number; levelName: string }) => {
    return myAthleteLevelIds.has(schedule.levelId) || myAthleteLevelNames.has(schedule.levelName);
  };

  const isSessionHighlighted = (session: { athletes?: { id: number }[]; athleteIds?: number[] }) => {
    if (session.athletes && session.athletes.length > 0) {
      return session.athletes.some((a) => myAthleteIds.has(a.id));
    }
    if (session.athleteIds && session.athleteIds.length > 0) {
      return session.athleteIds.some((id) => myAthleteIds.has(id));
    }
    return false;
  };

  const getEventIcon = (): keyof typeof Feather.glyphMap => {
    switch (event?.eventType) {
      case "competition": return "award";
      case "practice": return "activity";
      case "meeting": return "users";
      case "social": return "heart";
      case "fundraiser": return "gift";
      default: return "calendar";
    }
  };

  const handleRsvp = async (athleteId: number, status: "yes" | "no") => {
    if (pendingRsvps[athleteId]) return;
    
    setPendingRsvps(prev => ({ ...prev, [athleteId]: true }));
    try {
      await rsvpMutation.mutateAsync({ athleteId, status });
    } catch (err) {
      Alert.alert("Error", "Failed to update RSVP. Please try again.");
    } finally {
      setPendingRsvps(prev => ({ ...prev, [athleteId]: false }));
    }
  };

  const handleMemberRsvp = (status: RsvpStatus) => {
    memberRsvpMutation.mutate(status);
  };

  const getMemberRsvpStatus = (): RsvpStatus | null => {
    return event?.userRsvp?.status || null;
  };

  const rsvpDeadlinePassed = event?.rsvpDeadline ? new Date(event.rsvpDeadline) < new Date() : false;

  const handleSelectPhoto = async () => {
    console.log("[PhotoUpload] handleSelectPhoto called");
    try {
      console.log("[PhotoUpload] Requesting permission...");
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      console.log("[PhotoUpload] Permission result:", permissionResult);
      
      if (!permissionResult.granted) {
        Alert.alert(
          "Permission Required",
          "Please allow access to your photo library to upload photos.",
          [
            { text: "Cancel", style: "cancel" },
            ...(Platform.OS !== "web" ? [{
              text: "Open Settings",
              onPress: async () => {
                try {
                  await Linking.openSettings();
                } catch {}
              },
            }] : []),
          ]
        );
        return;
      }

      console.log("[PhotoUpload] Launching image picker...");
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.8,
        base64: false,
      });
      console.log("[PhotoUpload] Picker result:", result.canceled ? "canceled" : "selected");

      if (result.canceled) {
        return;
      }
      
      if (result.assets[0]) {
        const asset = result.assets[0];
        console.log("[PhotoUpload] Asset URI:", asset.uri);
        console.log("[PhotoUpload] Asset file size:", asset.fileSize);
        const captionToSend = photoCaption.trim() || undefined;
        
        const fileSizeBytes = asset.fileSize || 0;
        const maxSizeBytes = 5 * 1024 * 1024;
        
        if (fileSizeBytes > maxSizeBytes) {
          Alert.alert("File Too Large", "Please select an image smaller than 5MB.");
          return;
        }

        setIsUploadingPhoto(true);
        try {
          console.log("[PhotoUpload] Starting upload mutation...");
          await uploadPhotoMutation.mutateAsync({
            photoUri: asset.uri,
            caption: captionToSend,
          });
          console.log("[PhotoUpload] Upload successful!");
          setPhotoCaption("");
        } catch (uploadError) {
          console.log("[PhotoUpload] Upload error:", uploadError);
          throw uploadError;
        } finally {
          setIsUploadingPhoto(false);
        }
      }
    } catch (error) {
      console.log("[PhotoUpload] Error:", error);
      setIsUploadingPhoto(false);
      Alert.alert("Error", "Failed to select photo. Please try again.");
    }
  };

  const handleGetDirections = () => {
    if (event?.locationUrl) {
      Linking.openURL(event.locationUrl);
    } else if (event?.locationAddress) {
      const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.locationAddress)}`;
      Linking.openURL(url);
    } else if (event?.address) {
      const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.address)}`;
      Linking.openURL(url);
    }
  };

  const handleEnterScores = () => {
    if (event) {
      navigation.navigate("TeamMeetScores" as any, { eventId: event.id });
    }
  };

  const formatTimeDisplay = (time: string | undefined | null): string => {
    if (!time) return "--";
    const timeLower = time.toLowerCase().trim();
    if (timeLower.endsWith("am") || timeLower.endsWith("pm")) {
      return time;
    }
    const parts = timeLower.split(":");
    if (parts.length < 2) return time;
    const h = parseInt(parts[0]);
    const m = parts[1].replace(/[^\d]/g, "");
    if (isNaN(h)) return time;
    const ampm = h >= 12 ? "pm" : "am";
    const h12 = h % 12 || 12;
    return `${h12}:${m.padStart(2, "0")}${ampm}`;
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.primary }]}>
        <View style={[styles.header, { paddingTop: paddingTop + Spacing.sm }]}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
            <Feather name="arrow-left" size={24} color="#FFFFFF" />
            <ThemedText style={styles.backText} lightColor="#FFFFFF" darkColor="#FFFFFF">
              Back
            </ThemedText>
          </Pressable>
        </View>
        <View style={[styles.loadingContainer, { backgroundColor: theme.backgroundRoot }]}>
          <ActivityIndicator size="large" color={theme.primary} />
          <ThemedText style={styles.loadingText}>Loading event details...</ThemedText>
        </View>
      </View>
    );
  }

  if (error || !event) {
    return (
      <View style={[styles.container, { backgroundColor: theme.primary }]}>
        <View style={[styles.header, { paddingTop: paddingTop + Spacing.sm }]}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
            <Feather name="arrow-left" size={24} color="#FFFFFF" />
            <ThemedText style={styles.backText} lightColor="#FFFFFF" darkColor="#FFFFFF">
              Back
            </ThemedText>
          </Pressable>
        </View>
        <View style={[styles.loadingContainer, { backgroundColor: theme.backgroundRoot }]}>
          <Feather name="alert-circle" size={48} color={theme.textSecondary} />
          <ThemedText style={styles.errorText}>Unable to load event details</ThemedText>
          <Pressable onPress={() => navigation.goBack()} style={[styles.retryButton, { backgroundColor: theme.primary }]}>
            <ThemedText style={styles.retryButtonText} lightColor="#FFFFFF" darkColor="#FFFFFF">Go Back</ThemedText>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.primary }]}>
      <View style={[styles.header, { paddingTop: paddingTop + Spacing.sm }]}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
          <Feather name="arrow-left" size={24} color="#FFFFFF" />
          <ThemedText style={styles.backText} lightColor="#FFFFFF" darkColor="#FFFFFF">
            Back to Events & Meets
          </ThemedText>
        </Pressable>
      </View>

      <ContentScrollWrapper
        style={[styles.content, { backgroundColor: theme.backgroundRoot }]}
        contentContainerStyle={[styles.scrollContent, { paddingBottom }]}
      >
        <View style={[styles.heroCard, { backgroundColor: theme.primary }]}>
          {event.startDate ? (
            <View style={styles.heroDateBadge}>
              <ThemedText style={styles.heroMonth} lightColor="#FFFFFF" darkColor="#FFFFFF">
                {getMonthAbbrev(event.startDate)}
              </ThemedText>
              <ThemedText style={styles.heroDay} lightColor="#FFFFFF" darkColor="#FFFFFF">
                {getDayOfMonth(event.startDate)}
              </ThemedText>
              {isMultiDay && event.endDate ? (
                <ThemedText style={styles.heroEndDate} lightColor="rgba(255,255,255,0.8)" darkColor="rgba(255,255,255,0.8)">
                  - {getMonthAbbrev(event.endDate)} {getDayOfMonth(event.endDate)}
                </ThemedText>
              ) : null}
            </View>
          ) : null}

          <View style={[styles.heroContent, !event.startDate && styles.heroContentFull]}>
            <View style={styles.heroTitleRow}>
              <Feather name={getEventIcon()} size={20} color="#FFFFFF" />
              <ThemedText style={styles.heroTitle} lightColor="#FFFFFF" darkColor="#FFFFFF">
                {event.title}
              </ThemedText>
            </View>

            <View style={styles.heroBadges}>
              {event.rsvpEnabled ? (
                <View style={[styles.badge, { backgroundColor: "#F59E0B" }]}>
                  <ThemedText style={styles.badgeText}>RSVP Required</ThemedText>
                </View>
              ) : null}
              <View style={styles.attendeeCount}>
                <Feather name="users" size={14} color="rgba(255,255,255,0.9)" />
                <ThemedText style={styles.attendeeText} lightColor="rgba(255,255,255,0.9)" darkColor="rgba(255,255,255,0.9)">
                  {yesCount} attending
                </ThemedText>
              </View>
            </View>
          </View>
        </View>

        {event.eventType === "competition" ? (
          <Pressable
            onPress={handleEnterScores}
            style={[styles.scoresButton, { backgroundColor: "#F59E0B" }]}
          >
            <Feather name="award" size={20} color="#FFFFFF" />
            <ThemedText style={styles.scoresButtonText}>Enter Meet Scores</ThemedText>
          </Pressable>
        ) : null}

        {event.description ? (
          <ThemedText style={styles.description}>{event.description}</ThemedText>
        ) : null}

        <Card style={styles.infoCard}>
          <View style={styles.infoRow}>
            <View style={[styles.infoIcon, { backgroundColor: `${theme.primary}15` }]}>
              <Feather name="clock" size={20} color={theme.primary} />
            </View>
            <View style={styles.infoContent}>
              <ThemedText style={styles.infoLabel}>Date & Time</ThemedText>
              <ThemedText style={styles.infoValue}>
                {(() => {
                  const startFormatted = formatDate(event.startDate, "long");
                  const endFormatted = isMultiDay && event.endDate ? formatDate(event.endDate, "long") : "";
                  if (startFormatted && endFormatted) {
                    return `${startFormatted} -\n${endFormatted}`;
                  } else if (startFormatted) {
                    return startFormatted;
                  } else if (event.startDate) {
                    return event.startDate;
                  }
                  return "Date TBD";
                })()}
              </ThemedText>
              {event.isAllDay ? (
                <View style={[styles.allDayBadge, { backgroundColor: theme.backgroundSecondary }]}>
                  <ThemedText secondary style={styles.allDayText}>All Day Event</ThemedText>
                </View>
              ) : null}
            </View>
          </View>
        </Card>

        {event.scratchDate ? (
          <Card style={styles.infoCard}>
            <View style={styles.infoRow}>
              <View style={[styles.infoIcon, { backgroundColor: "#EF444415" }]}>
                <Feather name="alert-circle" size={20} color="#EF4444" />
              </View>
              <View style={styles.infoContent}>
                <ThemedText style={styles.infoLabel}>Scratch Deadline</ThemedText>
                <ThemedText style={[styles.infoValue, { color: "#EF4444" }]}>
                  {formatDate(event.scratchDate, "long")}
                </ThemedText>
                <ThemedText secondary style={styles.scratchNote}>
                  Submit scratches before this date to avoid penalties
                </ThemedText>
              </View>
            </View>
          </Card>
        ) : null}

        <Card style={styles.infoCard}>
          <View style={styles.infoRow}>
            <View style={[styles.infoIcon, { backgroundColor: `${theme.primary}15` }]}>
              <Feather name="map-pin" size={20} color={theme.primary} />
            </View>
            <View style={styles.infoContent}>
              <ThemedText style={styles.infoLabel}>Location</ThemedText>
              <ThemedText style={styles.infoValue}>{event.location}</ThemedText>
              {event.locationAddress ? (
                <ThemedText secondary style={styles.addressText}>{event.locationAddress}</ThemedText>
              ) : event.address ? (
                <ThemedText secondary style={styles.addressText}>{event.address}</ThemedText>
              ) : null}
              {event.locationUrl || event.locationAddress || event.address ? (
                <Pressable
                  onPress={handleGetDirections}
                  style={[styles.directionsButton, { backgroundColor: theme.primary }]}
                >
                  <Feather name="navigation" size={14} color="#FFFFFF" />
                  <ThemedText style={styles.directionsText}>Get Directions</ThemedText>
                </Pressable>
              ) : null}
            </View>
          </View>
        </Card>

        {event.doorFee ? (
          <Card style={styles.infoCard}>
            <View style={styles.infoRow}>
              <View style={[styles.infoIcon, { backgroundColor: "#22C55E15" }]}>
                <Feather name="dollar-sign" size={20} color="#22C55E" />
              </View>
              <View style={styles.infoContent}>
                <ThemedText style={styles.infoLabel}>Door Fee</ThemedText>
                <ThemedText style={styles.infoValue}>{event.doorFee}</ThemedText>
                {event.doorFeePaymentMethods ? (
                  <ThemedText secondary style={styles.paymentMethodsText}>
                    Payment: {event.doorFeePaymentMethods}
                  </ThemedText>
                ) : null}
              </View>
            </View>
          </Card>
        ) : null}

        {event.rsvpDeadline ? (() => {
          const deadlinePassed = new Date(event.rsvpDeadline) < new Date();
          return (
            <Card style={styles.infoCard}>
              <View style={styles.infoRow}>
                <View style={[styles.infoIcon, { backgroundColor: "#EF444415" }]}>
                  <Feather name="alert-circle" size={20} color="#EF4444" />
                </View>
                <View style={styles.infoContent}>
                  <ThemedText style={styles.infoLabel}>RSVP Deadline</ThemedText>
                  <ThemedText style={[styles.infoValue, { color: "#EF4444" }]}>
                    {formatDate(event.rsvpDeadline, "long")}
                  </ThemedText>
                  {deadlinePassed ? (
                    <View style={[styles.deadlineBadge, { backgroundColor: "#EF444420" }]}>
                      <ThemedText style={styles.deadlineBadgeText}>Deadline Passed</ThemedText>
                    </View>
                  ) : null}
                </View>
              </View>
            </Card>
          );
        })() : null}

        {event.rsvpEnabled && event.eventType !== "competition" ? (
          <Card style={styles.rsvpCard}>
            <View style={styles.rsvpHeader}>
              <Feather name="user" size={18} color={theme.text} />
              <ThemedText style={styles.rsvpTitle}>Your RSVP</ThemedText>
            </View>
            {event.rsvpDeadline ? (
              <ThemedText secondary style={styles.rsvpSubtitle}>
                {rsvpDeadlinePassed ? "RSVP deadline has passed" : `RSVP by ${formatDate(event.rsvpDeadline, "medium")}`}
              </ThemedText>
            ) : null}

            <View style={styles.memberRsvpButtons}>
              {(["yes", "maybe", "no"] as const).map((status) => {
                const currentStatus = getMemberRsvpStatus();
                const isActive = currentStatus === status;
                const isPending = memberRsvpMutation.isPending;

                return (
                  <Pressable
                    key={status}
                    onPress={() => handleMemberRsvp(status)}
                    disabled={isPending || rsvpDeadlinePassed}
                    style={({ pressed }) => [
                      styles.memberRsvpButton,
                      isActive && styles.memberRsvpButtonActive,
                      isActive && status === "yes" && { backgroundColor: "#10B98115", borderColor: "#10B981" },
                      isActive && status === "no" && { backgroundColor: "#EF444415", borderColor: "#EF4444" },
                      isActive && status === "maybe" && { backgroundColor: "#F59E0B15", borderColor: "#F59E0B" },
                      !isActive && { borderColor: isDark ? theme.border : "#E5E7EB" },
                      (pressed || isPending) && { opacity: 0.7 },
                      rsvpDeadlinePassed && { opacity: 0.5 },
                    ]}
                  >
                    <Feather
                      name={status === "yes" ? "check-circle" : status === "no" ? "x-circle" : "help-circle"}
                      size={18}
                      color={
                        isActive
                          ? status === "yes"
                            ? "#10B981"
                            : status === "no"
                            ? "#EF4444"
                            : "#F59E0B"
                          : theme.textSecondary
                      }
                    />
                    <ThemedText
                      style={[
                        styles.memberRsvpButtonText,
                        isActive && status === "yes" && { color: "#10B981" },
                        isActive && status === "no" && { color: "#EF4444" },
                        isActive && status === "maybe" && { color: "#F59E0B" },
                      ]}
                    >
                      {status === "yes" ? "Yes, I'll attend" : status === "no" ? "No, I can't" : "Maybe"}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>
          </Card>
        ) : null}

        {event.rsvpEnabled && athleteRsvpsWithNames.length > 0 ? (
          <Card style={styles.rsvpCard}>
            <View style={styles.rsvpHeader}>
              <Feather name="users" size={18} color={theme.text} />
              <ThemedText style={styles.rsvpTitle}>Athlete RSVPs</ThemedText>
            </View>
            <ThemedText secondary style={styles.rsvpSubtitle}>
              RSVP for each of your eligible athletes
            </ThemedText>

            {athleteRsvpsWithNames.map((rsvp) => {
              const isPending = pendingRsvps[rsvp.athleteId];
              const deadlinePassed = Boolean(event.rsvpDeadline && new Date(event.rsvpDeadline) < new Date());
              return (
                <View key={rsvp.athleteId} style={styles.athleteRsvpRow}>
                  <View style={styles.athleteInfo}>
                    <View style={[styles.athleteAvatar, { backgroundColor: theme.backgroundSecondary }]}>
                      <Feather name="user" size={16} color={theme.textSecondary} />
                    </View>
                    <ThemedText style={styles.athleteName}>{rsvp.athleteName}</ThemedText>
                  </View>
                  <View style={styles.rsvpButtons}>
                    <Pressable
                      onPress={() => handleRsvp(rsvp.athleteId, "yes")}
                      disabled={isPending || deadlinePassed}
                      style={({ pressed }) => [
                        styles.rsvpButton,
                        rsvp.status === "yes" && styles.rsvpButtonYesActive,
                        rsvp.status !== "yes" && styles.rsvpButtonInactive,
                        (pressed || isPending) && { opacity: 0.7 },
                        deadlinePassed && { opacity: 0.5 },
                      ]}
                    >
                      {isPending ? (
                        <ActivityIndicator size={14} color={rsvp.status === "yes" ? "#FFFFFF" : theme.textSecondary} />
                      ) : (
                        <Feather name="check" size={14} color={rsvp.status === "yes" ? "#FFFFFF" : theme.textSecondary} />
                      )}
                      <ThemedText style={[styles.rsvpButtonText, rsvp.status === "yes" && styles.rsvpButtonTextActive]}>
                        Yes
                      </ThemedText>
                    </Pressable>
                    <Pressable
                      onPress={() => handleRsvp(rsvp.athleteId, "no")}
                      disabled={isPending || deadlinePassed}
                      style={({ pressed }) => [
                        styles.rsvpButton,
                        rsvp.status === "no" && styles.rsvpButtonNoActive,
                        rsvp.status !== "no" && styles.rsvpButtonInactive,
                        (pressed || isPending) && { opacity: 0.7 },
                        deadlinePassed && { opacity: 0.5 },
                      ]}
                    >
                      {isPending ? (
                        <ActivityIndicator size={14} color={rsvp.status === "no" ? "#FFFFFF" : theme.textSecondary} />
                      ) : (
                        <Feather name="x" size={14} color={rsvp.status === "no" ? "#FFFFFF" : theme.textSecondary} />
                      )}
                      <ThemedText style={[styles.rsvpButtonText, rsvp.status === "no" && styles.rsvpButtonTextActive]}>
                        No
                      </ThemedText>
                    </Pressable>
                  </View>
                </View>
              );
            })}

            {event.rsvpDeadline && new Date(event.rsvpDeadline) < new Date() ? (
              <View style={styles.deadlineWarning}>
                <ThemedText style={styles.deadlineWarningText}>
                  The RSVP deadline has passed. You can no longer change your responses.
                </ThemedText>
              </View>
            ) : null}
          </Card>
        ) : null}

        {event.levelSchedules && event.levelSchedules.length > 0 ? (() => {
          const schedulesByDate = event.levelSchedules.reduce((acc, schedule) => {
            const rawDate = schedule.scheduleDate || "";
            const dateKey = schedule.scheduleDate 
              ? formatDate(schedule.scheduleDate, "long")
              : "Schedule";
            if (!acc[dateKey]) acc[dateKey] = { rawDate, schedules: [] };
            acc[dateKey].schedules.push(schedule);
            return acc;
          }, {} as Record<string, { rawDate: string; schedules: typeof event.levelSchedules }>);
          
          const dateKeys = Object.keys(schedulesByDate).sort((a, b) => {
            if (a === "Schedule") return 1;
            if (b === "Schedule") return -1;
            const dateA = schedulesByDate[a].rawDate;
            const dateB = schedulesByDate[b].rawDate;
            return dateA.localeCompare(dateB);
          });
          const hasMultipleDates = dateKeys.length > 1 || (dateKeys.length === 1 && dateKeys[0] !== "Schedule");

          return (
            <Card style={styles.scheduleCard}>
              <View style={styles.scheduleHeader}>
                <Feather name="clock" size={18} color={theme.text} />
                <ThemedText style={styles.scheduleTitle}>Schedule by Level</ThemedText>
              </View>
              <ThemedText secondary style={styles.scheduleSubtitle}>
                Check-in, warm-up, and competition times for each level
              </ThemedText>

              <View style={styles.scheduleTable}>
                <View style={[styles.scheduleRow, styles.scheduleHeaderRow]}>
                  <ThemedText style={[styles.scheduleCell, styles.scheduleLevelCell]}>Level</ThemedText>
                  <ThemedText style={[styles.scheduleCell, styles.scheduleTimeCell]}>Check-in</ThemedText>
                  <ThemedText style={[styles.scheduleCell, styles.scheduleTimeCell]}>Warm-up</ThemedText>
                  <ThemedText style={[styles.scheduleCell, styles.scheduleTimeCell]}>Compete</ThemedText>
                </View>

                {dateKeys.map((dateKey) => (
                  <View key={dateKey}>
                    {hasMultipleDates ? (
                      <View style={styles.scheduleDateHeaderInline}>
                        <Feather name="calendar" size={12} color={theme.textSecondary} />
                        <ThemedText style={styles.scheduleDateTextInline}>{dateKey}</ThemedText>
                      </View>
                    ) : null}

                    {schedulesByDate[dateKey].schedules.map((schedule) => {
                      const isHighlighted = isLevelHighlighted(schedule);
                      return (
                        <View
                          key={schedule.id || schedule.levelId}
                          style={[
                            styles.scheduleRow,
                            isHighlighted && { backgroundColor: `${theme.primary}08` },
                          ]}
                        >
                          <ThemedText
                            style={[
                              styles.scheduleCell,
                              styles.scheduleLevelCell,
                              isHighlighted && { color: theme.primary, fontWeight: "600" },
                            ]}
                          >
                            {schedule.levelName}
                          </ThemedText>
                          <ThemedText
                            style={[
                              styles.scheduleCell,
                              styles.scheduleTimeCell,
                              isHighlighted && { color: theme.primary, fontWeight: "500" },
                            ]}
                          >
                            {formatTimeDisplay(schedule.checkInTime)}
                          </ThemedText>
                          <ThemedText
                            style={[
                              styles.scheduleCell,
                              styles.scheduleTimeCell,
                              isHighlighted && { color: theme.primary, fontWeight: "500" },
                            ]}
                          >
                            {formatTimeDisplay(schedule.warmupTime)}
                          </ThemedText>
                          <ThemedText
                            style={[
                              styles.scheduleCell,
                              styles.scheduleTimeCell,
                              isHighlighted && { color: theme.primary, fontWeight: "500" },
                            ]}
                          >
                            {formatTimeDisplay(schedule.competeTime)}
                          </ThemedText>
                        </View>
                      );
                    })}
                  </View>
                ))}
              </View>
            </Card>
          );
        })() : null}

        {event.sessionSchedules && event.sessionSchedules.length > 0 ? (() => {
          const sessionsByDate = event.sessionSchedules.reduce((acc, session) => {
            const rawDate = session.scheduleDate || "";
            const dateKey = session.scheduleDate 
              ? formatDate(session.scheduleDate, "long")
              : "Schedule";
            if (!acc[dateKey]) acc[dateKey] = { rawDate, sessions: [] };
            acc[dateKey].sessions.push(session);
            return acc;
          }, {} as Record<string, { rawDate: string; sessions: typeof event.sessionSchedules }>);
          
          const dateKeys = Object.keys(sessionsByDate).sort((a, b) => {
            if (a === "Schedule") return 1;
            if (b === "Schedule") return -1;
            const dateA = sessionsByDate[a].rawDate;
            const dateB = sessionsByDate[b].rawDate;
            return dateA.localeCompare(dateB);
          });
          const hasMultipleDates = dateKeys.length > 1 || (dateKeys.length === 1 && dateKeys[0] !== "Schedule");

          return (
            <Card style={styles.scheduleCard}>
              <View style={styles.scheduleHeader}>
                <Feather name="clock" size={18} color={theme.text} />
                <ThemedText style={styles.scheduleTitle}>Schedule by Session</ThemedText>
              </View>
              <ThemedText secondary style={styles.scheduleSubtitle}>
                Check-in, warm-up, and competition times for each session
              </ThemedText>

              <View style={styles.scheduleTable}>
                <View style={[styles.scheduleRow, styles.scheduleHeaderRow]}>
                  <ThemedText style={[styles.scheduleCell, styles.scheduleLevelCell]}>Session</ThemedText>
                  <ThemedText style={[styles.scheduleCell, styles.scheduleTimeCell]}>Check-in</ThemedText>
                  <ThemedText style={[styles.scheduleCell, styles.scheduleTimeCell]}>Warm-up</ThemedText>
                  <ThemedText style={[styles.scheduleCell, styles.scheduleTimeCell]}>Compete</ThemedText>
                </View>

                {dateKeys.map((dateKey) => (
                  <View key={dateKey}>
                    {hasMultipleDates ? (
                      <View style={styles.scheduleDateHeaderInline}>
                        <Feather name="calendar" size={12} color={theme.textSecondary} />
                        <ThemedText style={styles.scheduleDateTextInline}>{dateKey}</ThemedText>
                      </View>
                    ) : null}

                    {sessionsByDate[dateKey].sessions.map((session) => {
                      const isHighlighted = isSessionHighlighted(session);
                      return (
                        <View
                          key={session.id}
                          style={[
                            styles.scheduleRow,
                            isHighlighted && { backgroundColor: `${theme.primary}08` },
                          ]}
                        >
                          <ThemedText
                            style={[
                              styles.scheduleCell,
                              styles.scheduleLevelCell,
                              isHighlighted && { color: theme.primary, fontWeight: "600" },
                            ]}
                          >
                            {session.sessionName || `Session ${session.sessionNumber}`}
                          </ThemedText>
                          <ThemedText
                            style={[
                              styles.scheduleCell,
                              styles.scheduleTimeCell,
                              isHighlighted && { color: theme.primary, fontWeight: "500" },
                            ]}
                          >
                            {formatTimeDisplay(session.checkInTime)}
                          </ThemedText>
                          <ThemedText
                            style={[
                              styles.scheduleCell,
                              styles.scheduleTimeCell,
                              isHighlighted && { color: theme.primary, fontWeight: "500" },
                            ]}
                          >
                            {formatTimeDisplay(session.warmupTime)}
                          </ThemedText>
                          <ThemedText
                            style={[
                              styles.scheduleCell,
                              styles.scheduleTimeCell,
                              isHighlighted && { color: theme.primary, fontWeight: "500" },
                            ]}
                          >
                            {formatTimeDisplay(session.competeTime)}
                          </ThemedText>
                        </View>
                      );
                    })}
                  </View>
                ))}
              </View>
            </Card>
          );
        })() : null}

        {Platform.OS === "web" ? (
          <div
            onClick={() => {
              console.log("[TEST] Web div clicked!");
              Alert.alert("Test", "Web div clicked!");
            }}
            style={{
              backgroundColor: "red",
              padding: 16,
              marginBottom: 16,
              borderRadius: 8,
              textAlign: "center",
              cursor: "pointer",
            }}
          >
            <span style={{ color: "white", fontWeight: "bold" }}>
              TEST BUTTON (Web div)
            </span>
          </div>
        ) : (
          <Pressable
            onPress={() => {
              console.log("[TEST] Test button pressed outside Card!");
              Alert.alert("Test", "Button works outside Card!");
            }}
            style={{
              backgroundColor: "red",
              padding: 16,
              marginBottom: 16,
              borderRadius: 8,
              alignItems: "center",
            }}
          >
            <ThemedText style={{ color: "white", fontWeight: "bold" }}>
              TEST BUTTON (Outside Card)
            </ThemedText>
          </Pressable>
        )}

        <Card style={styles.photosCard}>
          <View style={styles.photosHeader}>
            <Feather name="camera" size={18} color={theme.text} />
            <ThemedText style={styles.photosTitle}>Event Photos</ThemedText>
          </View>
          <ThemedText secondary style={styles.photosSubtitle}>
            Share your photos from this event
          </ThemedText>

          {approvedPhotos.length > 0 ? (
            <View style={styles.photoGrid}>
              {approvedPhotos.map((photo) => (
                <Pressable
                  key={photo.id}
                  onPress={() => setSelectedPhoto(photo)}
                  style={styles.photoThumbnailContainer}
                >
                  <Image
                    source={{ uri: photo.thumbnailUrl || photo.originalUrl }}
                    style={styles.photoThumbnail}
                    contentFit="cover"
                  />
                </Pressable>
              ))}
            </View>
          ) : (
            <View style={[styles.noPhotosContainer, { backgroundColor: theme.backgroundSecondary }]}>
              <Feather name="image" size={32} color={theme.textSecondary} />
              <ThemedText secondary style={styles.noPhotosText}>
                No photos yet. Be the first to share!
              </ThemedText>
            </View>
          )}

          <View style={styles.uploadSection}>
            <ThemedText style={styles.uploadLabel}>Add a Photo</ThemedText>
            <TextInput
              value={photoCaption}
              onChangeText={setPhotoCaption}
              placeholder="Add a caption (optional)"
              placeholderTextColor={theme.textSecondary}
              style={[
                styles.captionInput,
                {
                  backgroundColor: theme.backgroundSecondary,
                  color: theme.text,
                  borderColor: isDark ? theme.border : "#E5E7EB",
                },
              ]}
              maxLength={200}
            />
            <Pressable
              onPress={() => {
                console.log("[PhotoUpload] SELECT PHOTO BUTTON PRESSED");
                handleSelectPhoto();
              }}
              disabled={isUploadingPhoto}
              style={[
                styles.uploadButton,
                { backgroundColor: theme.primary },
                isUploadingPhoto && { opacity: 0.7 },
              ]}
            >
              {isUploadingPhoto ? (
                <ActivityIndicator size={18} color="#FFFFFF" />
              ) : (
                <Feather name="upload" size={18} color="#FFFFFF" />
              )}
              <ThemedText style={styles.uploadButtonText}>
                {isUploadingPhoto ? "Uploading..." : "Select Photo"}
              </ThemedText>
            </Pressable>
            <ThemedText secondary style={styles.uploadNote}>
              Photos are reviewed before appearing in the gallery
            </ThemedText>
          </View>
        </Card>

        <Modal
          visible={!!selectedPhoto}
          transparent
          animationType="fade"
          onRequestClose={() => setSelectedPhoto(null)}
        >
          <Pressable
            style={styles.modalOverlay}
            onPress={() => setSelectedPhoto(null)}
          >
            <View style={styles.modalContent}>
              {selectedPhoto ? (
                <>
                  <Image
                    source={{ uri: selectedPhoto.originalUrl }}
                    style={styles.modalImage}
                    contentFit="contain"
                  />
                  {selectedPhoto.caption ? (
                    <View style={[styles.modalCaption, { backgroundColor: "rgba(0,0,0,0.7)" }]}>
                      <ThemedText style={styles.modalCaptionText} lightColor="#FFFFFF" darkColor="#FFFFFF">
                        {selectedPhoto.caption}
                      </ThemedText>
                      <ThemedText style={styles.modalCaptionAuthor} lightColor="rgba(255,255,255,0.7)" darkColor="rgba(255,255,255,0.7)">
                        by {selectedPhoto.uploaderName}
                      </ThemedText>
                    </View>
                  ) : (
                    <View style={[styles.modalCaption, { backgroundColor: "rgba(0,0,0,0.7)" }]}>
                      <ThemedText style={styles.modalCaptionAuthor} lightColor="rgba(255,255,255,0.7)" darkColor="rgba(255,255,255,0.7)">
                        by {selectedPhoto.uploaderName}
                      </ThemedText>
                    </View>
                  )}
                </>
              ) : null}
              <Pressable
                onPress={() => setSelectedPhoto(null)}
                style={[
                  styles.modalCloseButton,
                  { top: Math.max(safeAreaInsets.top + Spacing.sm, Spacing.lg) }
                ]}
              >
                <Feather name="x" size={24} color="#FFFFFF" />
              </Pressable>
            </View>
          </Pressable>
        </Modal>
      </ContentScrollWrapper>
    </View>
  );
}

const { width: screenWidth } = Dimensions.get("window");
const photoSize = (screenWidth - Spacing.lg * 2 - Spacing.sm * 2 - Spacing.md * 2) / 3;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
  },
  backText: {
    fontSize: 16,
    marginLeft: Spacing.sm,
  },
  content: {
    flex: 1,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
  },
  scrollContent: {
    padding: Spacing.lg,
  },
  heroCard: {
    flexDirection: "row",
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.lg,
  },
  heroDateBadge: {
    alignItems: "center",
    marginRight: Spacing.lg,
  },
  heroMonth: {
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  heroDay: {
    fontSize: 32,
    fontWeight: "700",
  },
  heroEndDate: {
    fontSize: 12,
  },
  heroContent: {
    flex: 1,
  },
  heroContentFull: {
    flex: 1,
    marginLeft: 0,
  },
  heroTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: "700",
    marginLeft: Spacing.sm,
  },
  heroBadges: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  badge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
  },
  badgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "600",
  },
  attendeeCount: {
    flexDirection: "row",
    alignItems: "center",
  },
  attendeeText: {
    fontSize: 13,
    marginLeft: Spacing.xs,
  },
  scoresButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.lg,
  },
  scoresButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: Spacing.sm,
  },
  description: {
    fontSize: 15,
    marginBottom: Spacing.lg,
    lineHeight: 22,
  },
  infoCard: {
    marginBottom: Spacing.md,
  },
  infoRow: {
    flexDirection: "row",
  },
  infoIcon: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: Spacing.xs,
  },
  infoValue: {
    fontSize: 15,
    lineHeight: 22,
  },
  allDayBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    marginTop: Spacing.sm,
  },
  allDayText: {
    fontSize: 12,
  },
  addressText: {
    fontSize: 14,
    marginTop: Spacing.xs,
  },
  paymentMethodsText: {
    fontSize: 13,
    marginTop: Spacing.xs,
  },
  scratchNote: {
    fontSize: 12,
    marginTop: Spacing.xs,
  },
  directionsButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.md,
  },
  directionsText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "500",
    marginLeft: Spacing.xs,
  },
  rsvpCard: {
    marginBottom: Spacing.md,
  },
  rsvpHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.xs,
  },
  rsvpTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginLeft: Spacing.sm,
  },
  rsvpSubtitle: {
    fontSize: 13,
    marginBottom: Spacing.md,
  },
  athleteRsvpRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.05)",
  },
  athleteInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  athleteAvatar: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.sm,
  },
  athleteName: {
    fontSize: 15,
    fontWeight: "500",
  },
  rsvpButtons: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  rsvpButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
  },
  rsvpButtonInactive: {
    borderColor: "rgba(0,0,0,0.1)",
    backgroundColor: "transparent",
  },
  rsvpButtonYesActive: {
    backgroundColor: "#10B981",
    borderColor: "#10B981",
  },
  rsvpButtonNoActive: {
    backgroundColor: "#EF4444",
    borderColor: "#EF4444",
  },
  rsvpButtonText: {
    fontSize: 13,
    marginLeft: Spacing.xs,
  },
  rsvpButtonTextActive: {
    color: "#FFFFFF",
  },
  memberRsvpButtons: {
    flexDirection: "column",
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  memberRsvpButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  memberRsvpButtonActive: {
    borderWidth: 2,
  },
  memberRsvpButtonText: {
    fontSize: 15,
    fontWeight: "500",
  },
  deadlineBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    marginTop: Spacing.xs,
  },
  deadlineBadgeText: {
    color: "#EF4444",
    fontSize: 11,
    fontWeight: "600",
  },
  deadlineWarning: {
    backgroundColor: "#FEF2F2",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
    marginTop: Spacing.md,
  },
  deadlineWarningText: {
    color: "#EF4444",
    fontSize: 13,
    textAlign: "center",
  },
  scheduleCard: {
    marginBottom: Spacing.md,
  },
  scheduleHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.xs,
  },
  scheduleTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginLeft: Spacing.sm,
  },
  scheduleSubtitle: {
    fontSize: 13,
    marginBottom: Spacing.md,
  },
  scheduleDateGroup: {
    marginTop: Spacing.md,
  },
  scheduleDateHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    marginBottom: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  scheduleDateText: {
    fontSize: 14,
    fontWeight: "600",
  },
  scheduleDateHeaderInline: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    marginTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.05)",
    backgroundColor: "rgba(0,0,0,0.02)",
  },
  scheduleDateTextInline: {
    fontSize: 13,
    fontWeight: "600",
  },
  scheduleTable: {
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.1)",
  },
  scheduleRow: {
    flexDirection: "row",
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.05)",
  },
  scheduleHeaderRow: {
    backgroundColor: "rgba(0,0,0,0.02)",
  },
  scheduleCell: {
    fontSize: 13,
  },
  scheduleLevelCell: {
    flex: 1,
    fontWeight: "500",
  },
  scheduleTimeCell: {
    width: 70,
    textAlign: "center",
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
  },
  loadingText: {
    fontSize: 16,
    marginTop: Spacing.md,
  },
  errorText: {
    fontSize: 16,
    marginTop: Spacing.md,
    marginBottom: Spacing.lg,
    textAlign: "center",
  },
  retryButton: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  retryButtonText: {
    fontSize: 15,
    fontWeight: "600",
  },
  photosCard: {
    marginBottom: Spacing.md,
  },
  photosHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.xs,
  },
  photosTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginLeft: Spacing.sm,
  },
  photosSubtitle: {
    fontSize: 13,
    marginBottom: Spacing.md,
  },
  photoGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  photoThumbnailContainer: {
    width: photoSize,
    height: photoSize,
    borderRadius: BorderRadius.sm,
    overflow: "hidden",
  },
  photoThumbnail: {
    width: "100%",
    height: "100%",
  },
  noPhotosContainer: {
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.xl,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.lg,
  },
  noPhotosText: {
    fontSize: 14,
    marginTop: Spacing.sm,
    textAlign: "center",
  },
  uploadSection: {
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.05)",
    paddingTop: Spacing.md,
  },
  uploadLabel: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: Spacing.sm,
  },
  captionInput: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    fontSize: 15,
    marginBottom: Spacing.md,
  },
  uploadButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.md,
  },
  uploadButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600",
    marginLeft: Spacing.sm,
  },
  uploadNote: {
    fontSize: 12,
    marginTop: Spacing.sm,
    textAlign: "center",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.9)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  modalImage: {
    width: "100%",
    height: "70%",
  },
  modalCaption: {
    position: "absolute",
    bottom: 80,
    left: Spacing.lg,
    right: Spacing.lg,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  modalCaptionText: {
    fontSize: 15,
    lineHeight: 22,
  },
  modalCaptionAuthor: {
    fontSize: 13,
    marginTop: Spacing.xs,
  },
  modalCloseButton: {
    position: "absolute",
    top: 60,
    right: Spacing.lg,
    padding: Spacing.md,
  },
});
