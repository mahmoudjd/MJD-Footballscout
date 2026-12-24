import React from "react";
import { router } from "expo-router";
import { LayoutAnimation, Linking, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "@/src/components/ui/Text";
import { Ionicons } from "@expo/vector-icons";
import ScreenContainer from "@/src/components/ui/ScreenContainer";
import ListRow from "@/src/components/ui/ListRow";
import ScreenHeader from "@/src/components/nav/ScreenHeader";
import { spacing, typography } from "@/src/constants/Theme";
import { useColors } from "@/src/utils/useColors";
import { SUPPORT_EMAIL } from "@/src/constants/legal";

type HelpStep = {
  title: string;
  description: string;
  href: string;
};

type FaqItem = { question: string; answer: string; tips?: string[] };
type FaqGroup = { title: string; items: FaqItem[] };

const helpSteps: HelpStep[] = [
  { title: "Discover players", description: "Browse the database and narrow it with position and profile filters.", href: "/(tabs)/playerList" },
  { title: "Search the web", description: "Find a player by name and import scouting data from connected sources.", href: "/(tabs)/search" },
  { title: "Compare profiles", description: "Review ELO, market value, age and profile details side by side.", href: "/account/compare" },
  { title: "Build watchlists", description: "Group interesting players into shortlists for later decisions.", href: "/account/watchlists" },
  { title: "Build your squad", description: "Place primary targets and alternatives into a formation and reveal gaps.", href: "/shadow-team" },
  { title: "Manage recruitment", description: "Move candidates through a pipeline and coordinate every decision.", href: "/account/recruitment" },
];

const faqGroups: FaqGroup[] = [
  {
    title: "Players & Data",
    items: [
      { question: "How do I find a player?", answer: "Use Players to filter existing profiles or Search to look up a player by name across the connected web sources.", tips: ["Enter at least 2 characters.", "Try the full name when several players share a surname."] },
      { question: "How do I refresh player data?", answer: "Open the player profile and tap the refresh icon. The app checks the connected sources and keeps the existing profile when no reliable update is found." },
      { question: "What does the ELO value mean?", answer: "ELO is a relative performance indicator used to compare players. Read the 0–100 value together with age, position and scouting context." },
      { question: "How are similar players selected?", answer: "The recommendation score compares position, age, ELO, market value, preferred foot and nationality. Each result includes match reasons." },
    ],
  },
  {
    title: "Scouting Workflow",
    items: [
      { question: "How do I compare players?", answer: "Open Compare, select at least 2 players and see them side by side. More than 2 players are ranked." },
      { question: "Who can edit a scouting report?", answer: "Authenticated users can create a report. You can edit or delete only your own report, while the profile shows the combined scouting summary." },
      { question: "What is a watchlist?", answer: "A watchlist is a private collection of players. Use separate lists for transfer targets, position needs or follow-up scouting." },
      { question: "How does the Squad builder work?", answer: "Choose a formation and add candidates to each position. The first player is the primary choice; others form the positional shortlist. The dashboard then calculates coverage, age, ELO and value.", tips: ["Tap Make primary to promote an alternative.", "A player used in several positions is flagged as a duplicate."] },
      { question: "What is the Recruitment Pipeline?", answer: "The pipeline tracks every candidate from discovery through video review, live scouting, shortlist, approval and negotiation with priorities and decision notes." },
    ],
  },
  {
    title: "Account & Security",
    items: [
      { question: "What if I forgot my password?", answer: "Open Forgot password from the login screen, submit your email and follow the reset link. The response never reveals whether an account exists." },
      { question: "Why do I need to verify my email?", answer: "New password-based accounts confirm their email before first sign-in. Verification links expire and can be requested again from the login screen." },
      { question: "Are Squad builder and Recruitment free?", answer: "Yes. Every scouting tool — including the Squad builder and the Recruitment pipeline — is available to all signed-in users at no cost." },
    ],
  },
];

function FaqRow({ item, last }: { item: FaqItem; last: boolean }) {
  const colors = useColors();
  const [open, setOpen] = React.useState(false);
  const toggle = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpen((current) => !current);
  };
  return (
    <>
      <ListRow last={last || open} accessibilityState={{ expanded: open }} onPress={toggle}>
        <Text style={[typography.rowTitle, styles.grow, { color: colors.text }]}>{item.question}</Text>
        <Ionicons name={open ? "remove" : "add"} size={20} color={colors.tint} />
      </ListRow>
      {open ? (
        <View style={styles.answer}>
          {[item.answer, ...(item.tips ?? []).map((tip) => `• ${tip}`)].map((line) => (
            <Text key={line} style={[styles.text, { color: colors.notification }]}>{line}</Text>
          ))}
        </View>
      ) : null}
    </>
  );
}

export default function HelpScreen() {
  const colors = useColors();
  const heading = [typography.h2, { color: colors.text }];

  return (
    <ScreenContainer edgeToEdge>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader title="Help center" />

        <View>
          <Text accessibilityRole="header" style={heading}>Getting started</Text>
          {helpSteps.map((step, index) => (
            <ListRow key={step.title} last={index === helpSteps.length - 1} onPress={() => router.push(step.href as never)}>
              <View style={styles.grow}>
                <Text style={[typography.rowTitle, { color: colors.text }]}>{step.title}</Text>
                <Text style={[typography.small, { color: colors.notification }]}>{step.description}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.notification} />
            </ListRow>
          ))}
        </View>

        {faqGroups.map((group) => (
          <View key={group.title}>
            <Text accessibilityRole="header" style={heading}>{group.title}</Text>
            {group.items.map((item, index) => (
              <FaqRow key={item.question} item={item} last={index === group.items.length - 1} />
            ))}
          </View>
        ))}

        <View style={styles.contact}>
          <Text accessibilityRole="header" style={heading}>Still need help?</Text>
          <Text style={[styles.text, { color: colors.notification }]}>
            For account or data questions, email{" "}
            <Text
              accessibilityRole="link"
              style={{ color: colors.tint, fontWeight: "600" }}
              onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)}
            >
              {SUPPORT_EMAIL}
            </Text>
            . Your data stays in sync across web and mobile.
          </Text>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { gap: 28, paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  grow: { flex: 1, minWidth: 0, gap: 2 },
  answer: { gap: 6, paddingBottom: 14 },
  text: { fontSize: 14, lineHeight: 21 },
  contact: { gap: 8 },
});
