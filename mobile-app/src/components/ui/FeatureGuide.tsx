import React, { useCallback, useContext, useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "@/src/components/ui/Text";
import { Ionicons } from "@expo/vector-icons";
import Colors from "@/src/constants/Colors";
import { radius, typography } from "@/src/constants/Theme";
import IconButton from "@/src/components/ui/IconButton";
import { AppContext } from "@/src/context/AppContext";
import { hasSeenHelpGuide, markHelpGuideAsSeen } from "@/src/utils/helpGuideStorage";

export type GuideSection = {
  id: string;
  title: string;
  description: string;
  steps: string[];
};

type Props = {
  guideId: string;
  title: string;
  description: string;
  sections: GuideSection[];
  triggerLabel?: string;
  autoOpen?: boolean;
};

export default function FeatureGuide({
  guideId,
  title,
  description,
  sections,
  triggerLabel = "Help",
  autoOpen = true,
}: Props) {
  const { isDark } = useContext(AppContext);
  const colorKey = isDark ? "dark" : "light";
  const [isVisible, setIsVisible] = useState(false);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadSeen = async () => {
      try {
        const seen = await hasSeenHelpGuide(guideId);
        if (!isMounted) return;
        if (!seen && autoOpen) {
          setIsVisible(true);
        }
      } finally {
        if (isMounted) {
          setIsReady(true);
        }
      }
    };

    void loadSeen();
    return () => {
      isMounted = false;
    };
  }, [guideId, autoOpen]);

  // However it is closed: a guide never opens by itself twice.
  const handleClose = useCallback(() => {
    setIsVisible(false);
    void markHelpGuideAsSeen(guideId);
  }, [guideId]);

  return (
    <>
      <IconButton
        icon="help-circle-outline"
        tone="notification"
        accessibilityLabel={triggerLabel}
        onPress={() => setIsVisible(true)}
      />

      {isReady ? (
        <Modal
          animationType="fade"
          transparent
          visible={isVisible}
          onRequestClose={handleClose}
        >
          <View style={styles.overlay}>
            <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
            <View
              style={[
                styles.modalCard,
                {
                  backgroundColor: Colors[colorKey].card,
                  borderColor: Colors[colorKey].border,
                },
              ]}
            >
              <View style={styles.headerRow}>
                <View style={styles.titleWrap}>
                  <Ionicons name="information-circle-outline" size={20} color={Colors[colorKey].tint} />
                  <Text style={[styles.modalTitle, { color: Colors[colorKey].text }]}>{title}</Text>
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel="Close guide" hitSlop={8} onPress={handleClose} style={styles.closeButton}>
                  <Ionicons name="close" size={18} color={Colors[colorKey].notification} />
                </Pressable>
              </View>

              <Text style={[styles.modalDescription, { color: Colors[colorKey].notification }]}>
                {description}
              </Text>

              <ScrollView style={styles.sectionScroll} contentContainerStyle={styles.sectionScrollContent}>
                {sections.map((section) => (
                  <View
                    key={section.id}
                    style={[
                      styles.sectionCard,
                      {
                        borderColor: Colors[colorKey].border,
                        backgroundColor: Colors[colorKey].background,
                      },
                    ]}
                  >
                    <Text style={[styles.sectionTitle, { color: Colors[colorKey].text }]}>{section.title}</Text>
                    <Text style={[styles.sectionDescription, { color: Colors[colorKey].notification }]}>
                      {section.description}
                    </Text>
                    {section.steps.map((step) => (
                      <View key={`${section.id}-${step}`} style={styles.stepRow}>
                        <Text style={[styles.stepBullet, { color: Colors[colorKey].tint }]}>•</Text>
                        <Text style={[styles.stepText, { color: Colors[colorKey].text }]}>{step}</Text>
                      </View>
                    ))}
                  </View>
                ))}
              </ScrollView>

              <View style={styles.footerRow}>
                <Pressable
                  accessibilityRole="button"
                  onPress={handleClose}
                  style={[styles.primaryButton, { backgroundColor: Colors[colorKey].accent }]}
                >
                  <Text style={[styles.primaryButtonText, { color: Colors[colorKey].accentText }]}>Got it</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(11,15,14,0.5)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 16,
  },
  modalCard: {
    width: "100%",
    maxWidth: 520,
    maxHeight: "86%",
    borderWidth: 1,
    borderRadius: radius.sheet,
    padding: 18,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  titleWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
  },
  closeButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  modalTitle: {
    ...typography.h2,
    flex: 1,
  },
  modalDescription: {
    marginTop: 8,
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 10,
  },
  sectionScroll: {
    flexGrow: 0,
  },
  sectionScrollContent: {
    gap: 8,
    paddingBottom: 6,
  },
  sectionCard: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "800",
  },
  sectionDescription: {
    fontSize: 13,
    marginTop: 2,
    marginBottom: 5,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
    marginTop: 2,
  },
  stepBullet: {
    marginTop: 1,
    fontWeight: "800",
  },
  stepText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 17,
  },
  footerRow: {
    marginTop: 10,
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
  },
  primaryButton: {
    borderRadius: radius.md,
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  primaryButtonText: {
    fontWeight: "700",
  },
});
