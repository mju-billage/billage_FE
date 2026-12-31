import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Badge from '../Badge/Badge';
import ProgressBar from '../../Feedback/Progress Bar/ProgressBar';
import { formatWon } from '../../../utils/currency';
import { truncateWithEllipsis } from '../../../utils/truncateWithEllipsis';
import type { DuesProgress } from '../../../types/dashboard';
import {
  BORDER_NEUTRAL_NORMAL,
  FILL_NEUTRAL_NORMAL,
  FOREGROUND_DISABLED,
  FOREGROUND_NEUTRAL_NORMAL,
  FOREGROUND_NEUTRAL_SUBTLE,
  FOREGROUND_PRIMARY,
  FOREGROUND_SECONDARY,
  BASIC_0,
} from '../../../constants/colors';
import { TYPOGRAPHY } from '../../../constants/typography';

const MEMBER_ICON = require('../../../assets/icons/user/Member.png');
const CARD_WIDTH = 280;

type DuesProgressCardState = 'active' | 'upcoming' | 'ended';

type DateBadgeStatus = 'positive' | 'warning' | 'destructive' | 'neutral';

type DuesProgressCardProps = (
  | { type: 'dashboard'; progress: DuesProgress; width?: number }
  | {
      type: 'paymentManagement';
      title: string;
      dateBadgeLabel: string;
      dateBadgeStatus?: DateBadgeStatus;
      paidMemberCount: number;
      totalMemberCount: number;
      paidAmount: number;
      totalAmount: number;
      progressRatio: number;
    }
) & {
  state?: DuesProgressCardState;
  onPress?: () => void;
  fullWidth?: boolean;
};

function DuesProgressCard(props: DuesProgressCardProps) {
  const state = props.state ?? 'active';
  const inner =
    props.type === 'paymentManagement' ? (
      <PaymentManagementCard {...props} state={state} />
    ) : (
      <DashboardCard progress={props.progress} state={state} width={props.width} />
    );

  if (!props.onPress) {
    return inner;
  }
  return <Pressable onPress={props.onPress}>{inner}</Pressable>;
}

function DateBadge({
  label,
  state,
  activeStatus,
}: {
  label: string;
  state: DuesProgressCardState;
  activeStatus: DateBadgeStatus;
}) {
  return (
    <Badge
      label={label}
      status={state === 'active' ? activeStatus : 'neutral'}
    />
  );
}

function DashboardCard({
  progress,
  state,
  width,
}: {
  progress: DuesProgress;
  state: DuesProgressCardState;
  width?: number;
}) {
  const ended = state === 'ended';
  return (
    <View
      style={[
        styles.card,
        styles.cardDashboard,
        width != null && { width },
        ended && styles.cardEnded,
      ]}
    >
      <View style={styles.badgeRowStart}>
        <DateBadge label={progress.dDayLabel} state={state} activeStatus="destructive" />
        <Text
          style={[styles.groupName, ended && styles.textEnded]}
          numberOfLines={1}
          accessibilityLabel={progress.groupName}
        >
          {truncateWithEllipsis(progress.groupName)}
        </Text>
      </View>
      <Text style={[styles.description, ended && styles.textEnded]}>
        {progress.description}
      </Text>
      <Text style={[styles.highlightDescription, ended && styles.textEnded]}>
        {progress.highlightCount != null && (
          <Text style={ended ? undefined : styles.highlightCount}>
            {progress.highlightCount}
          </Text>
        )}
        {progress.highlightDescription}
      </Text>
      <View style={styles.progressFooter}>
        <Image
          source={MEMBER_ICON}
          style={[styles.memberIcon, ended && styles.iconEnded]}
        />
        <Text style={[styles.memberCountText, ended && styles.textEnded]}>
          <Text style={ended ? undefined : styles.memberCountPaid}>
            {progress.paidMemberCount}
          </Text>
          /{progress.totalMemberCount}
        </Text>
      </View>
      <ProgressBar
        progress={progress.progressRatio}
        muted={ended}
        trackColor={BORDER_NEUTRAL_NORMAL}
      />
    </View>
  );
}

type PaymentManagementCardProps = Extract<
  DuesProgressCardProps,
  { type: 'paymentManagement' }
> & { state: DuesProgressCardState; fullWidth?: boolean };

function PaymentManagementCard({
  title,
  dateBadgeLabel,
  dateBadgeStatus = 'neutral',
  paidMemberCount,
  totalMemberCount,
  paidAmount,
  totalAmount,
  progressRatio,
  state,
}: PaymentManagementCardProps) {
  const ended = state === 'ended';
  return (
    <View style={[styles.card, styles.cardPaymentManagement, ended && styles.cardEnded]}>
      <View style={styles.badgeRow}>
        <Text
          style={[styles.groupNamePaymentManagement, ended && styles.textEnded]}
          numberOfLines={1}
          accessibilityLabel={title}
        >
          {truncateWithEllipsis(title)}
        </Text>
        <DateBadge label={dateBadgeLabel} state={state} activeStatus={dateBadgeStatus} />
      </View>
      <View style={styles.paymentSummaryRow}>
        <View style={styles.paymentSummaryColumn}>
          <Text style={[styles.paymentSummaryText, ended && styles.textEnded]}>
            {paidMemberCount}
            <Text style={!ended && styles.paymentSummarySubtle}>
              /{totalMemberCount}명
            </Text>
          </Text>
        </View>
        <View
          style={styles.paymentAmountRow}
          accessible
          accessibilityLabel={`${formatWon(paidAmount)}원 / ${formatWon(totalAmount)}원`}
        >
          <Text style={[styles.paymentAmountPaid, ended && styles.textEnded]}>
            {formatWon(paidAmount)}
          </Text>
          <Text style={[styles.paymentAmountPaid, ended && styles.textEnded]}>원</Text>
          <Text
            style={[styles.paymentAmountTotal, styles.paymentAmountSlash, ended && styles.textEnded]}
          >
            /
          </Text>
          <Text style={[styles.paymentAmountTotal, ended && styles.textEnded]}>
            {formatWon(totalAmount)}
          </Text>
          <Text style={[styles.paymentAmountTotal, ended && styles.textEnded]}>원</Text>
        </View>
      </View>
      <ProgressBar
        progress={progressRatio}
        muted={ended}
        trackColor={ended ? BORDER_NEUTRAL_NORMAL : undefined}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: BASIC_0,
    borderRadius: 8,
    width: CARD_WIDTH,
    padding: 16,
  },
  cardDashboard: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  cardFullWidth: {
    width: '100%',
  },
  cardPaymentManagement: {
    width: '100%',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  cardEnded: {
    backgroundColor: FILL_NEUTRAL_NORMAL,
    borderRadius: 16,
  },
  textEnded: {
    color: FOREGROUND_DISABLED,
  },
  iconEnded: {
    tintColor: FOREGROUND_DISABLED,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  },
  badgeRowStart: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  groupName: {
    ...TYPOGRAPHY.subtitle3,
    color: FOREGROUND_NEUTRAL_NORMAL,
  },
  groupNamePaymentManagement: {
    ...TYPOGRAPHY.subtitle4,
    color: FOREGROUND_PRIMARY,
  },
  description: {
    ...TYPOGRAPHY.subtitle3,
    color: FOREGROUND_NEUTRAL_SUBTLE,
    // 피그마의 이 줄 상자는 17 (subtitle3 줄높이 20보다 3 작음)
    lineHeight: 17,
  },
  highlightDescription: {
    ...TYPOGRAPHY.h2,
    color: FOREGROUND_PRIMARY,
    marginTop: 2,
    marginBottom: 0,
  },
  highlightCount: {
    color: FOREGROUND_SECONDARY,
  },
  progressFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginBottom: 8,
  },
  memberIcon: {
    width: 14,
    height: 14,
    tintColor: FOREGROUND_NEUTRAL_SUBTLE,
  },
  memberCountText: {
    ...TYPOGRAPHY.body3,
    color: FOREGROUND_NEUTRAL_SUBTLE,
  },
  memberCountPaid: {
    color: FOREGROUND_PRIMARY,
  },
  paymentSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  paymentSummaryColumn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  paymentSummaryText: {
    ...TYPOGRAPHY.h3,
    color: FOREGROUND_PRIMARY,
  },
  paymentSummarySubtle: {
    color: FOREGROUND_NEUTRAL_SUBTLE,
  },
  paymentAmountRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  paymentAmountSlash: {
    marginHorizontal: 2,
  },
  paymentAmountPaid: {
    ...TYPOGRAPHY.body3,
    color: FOREGROUND_PRIMARY,
  },
  paymentAmountTotal: {
    ...TYPOGRAPHY.body3,
    color: FOREGROUND_NEUTRAL_SUBTLE,
  },
});

export default DuesProgressCard;
