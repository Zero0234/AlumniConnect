import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { Session } from '@supabase/supabase-js';
import { AuthScreen, RegisterPayload } from './src/screens/AuthScreen';
import { colors } from './src/theme/colors';
import { supabase } from './src/services/supabase';
import {
  loadAnnouncements,
  loadEngagement,
  loadEvents,
  loadJobs,
  loadMessages,
  loadProfile,
  loadYearbooks,
  loginUsingIdentifier,
  registerForEvent,
  requestRewardRedemption,
  saveProfile,
  sendMessage,
} from './src/services/api';
import {
  DEMO_ANNOUNCEMENTS,
  DEMO_ENGAGEMENT,
  DEMO_EVENTS,
  DEMO_JOBS,
  DEMO_PROFILE,
  DEMO_YEARBOOKS,
} from './src/services/mockData';
import {
  AlumniEvent,
  AlumniProfile,
  Announcement,
  EngagementSummary,
  JobOpportunity,
  Yearbook,
} from './src/types';

const NAVY = '#002B73';
const NAVY_DARK = '#00245F';
const NAVY_LIGHT = '#16458F';
const GOLD = '#F7CF24';
const INK = '#172B4D';
const MUTED = '#78869B';
const LINE = '#E3E8EF';
const BG = '#F5F7FB';

type MainTab = 'feeds' | 'home' | 'messages' | 'more';
type Screen = MainTab | 'events' | 'profile' | 'announcements' | 'yearbook' | 'engagement' | 'jobs' | 'contact' | 'settings' | 'privacy' | 'about';
type ChatMessage = { id: string; body: string; sender: 'alumni' | 'office'; created_at: string };

const MAIN_TABS: { key: MainTab; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'feeds', label: 'Feeds', icon: 'newspaper-outline' },
  { key: 'home', label: 'Home', icon: 'home-outline' },
  { key: 'messages', label: 'Messages', icon: 'chatbubbles-outline' },
  { key: 'more', label: 'Other', icon: 'grid-outline' },
];

const ANNOUNCEMENT_THUMBNAILS = [
  require('./src/assets/announcement-thumbnails/annual-meeting.png'),
  require('./src/assets/announcement-thumbnails/meet-and-greet.png'),
  require('./src/assets/announcement-thumbnails/world-teachers.png'),
];

const Crest = ({ size = 42 }: { size?: number }) => (
  <View style={[styles.crestRing, { width: size, height: size, borderRadius: size / 2 }]}>
    <Image source={require('./src/assets/columban-crest.png')} style={{ width: size - 5, height: size - 5, borderRadius: size / 2 }} resizeMode="cover" />
  </View>
);

function formatDate(value: string, options?: Intl.DateTimeFormatOptions) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-PH', options || { month: 'short', day: 'numeric', year: 'numeric' });
}
function formatTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' });
}
function initials(profile: AlumniProfile) {
  return `${profile.first_name?.trim()?.[0] || 'A'}${profile.last_name?.trim()?.[0] || 'C'}`.toUpperCase();
}

function BrandWordmark({ size = 18 }: { size?: number }) {
  return <Text style={[styles.brandWordmark, { fontSize: size }]}>Alumni<Text style={{ color: GOLD }}>Connect</Text></Text>;
}

function PageHeader({
  title,
  subtitle,
  onBack,
  right,
}: {
  title: string;
  subtitle?: string;
  onBack: () => void;
  right?: React.ReactNode;
}) {
  return (
    <View style={styles.pageHeader}>
      <Pressable onPress={onBack} style={styles.headerSide} hitSlop={10}>
        <Ionicons name="chevron-back" size={25} color="#FFFFFF" />
      </Pressable>
      <View style={styles.headerTitleWrap}>
        <Text style={styles.pageHeaderTitle}>{title}</Text>
        {subtitle ? <Text style={styles.pageHeaderSubtitle}>{subtitle}</Text> : null}
      </View>
      <View style={[styles.headerSide, styles.headerSideRight]}>{right || <View style={{ width: 25 }} />}</View>
    </View>
  );
}

function BellButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.bellButton} hitSlop={9}>
      <Ionicons name="notifications" size={22} color="#FFFFFF" />
      <View style={styles.bellDot} />
    </Pressable>
  );
}

function BottomNavigation({ active, onNavigate }: { active: MainTab; onNavigate: (tab: MainTab) => void }) {
  return (
    <View style={styles.bottomNavigation}>
      {MAIN_TABS.map((item) => {
        const selected = active === item.key;
        return (
          <Pressable key={item.key} onPress={() => onNavigate(item.key)} style={styles.bottomNavigationItem}>
            <Ionicons name={item.icon} size={22} color={selected ? '#FFFFFF' : '#C9D5E8'} />
            <Text style={[styles.bottomNavigationLabel, selected && styles.bottomNavigationLabelActive]}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function Card({ children, style }: { children: React.ReactNode; style?: any }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.sectionTitleRow}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action ? <Pressable onPress={onAction} hitSlop={8}><Text style={styles.sectionAction}>{action}</Text></Pressable> : null}
    </View>
  );
}

function Pill({ label, tone = 'blue' }: { label: string; tone?: 'blue' | 'gold' | 'green' | 'gray' | 'red' | 'purple' }) {
  const palette = {
    blue: { bg: '#EAF0FC', color: '#1E4A8E' },
    gold: { bg: '#FFF6CC', color: '#947100' },
    green: { bg: '#E6F7EF', color: '#16865B' },
    gray: { bg: '#EEF1F5', color: '#718096' },
    red: { bg: '#FCEBED', color: '#BA4A52' },
    purple: { bg: '#F1EDFA', color: '#7554B4' },
  }[tone];
  return <View style={[styles.pill, { backgroundColor: palette.bg }]}><Text style={[styles.pillText, { color: palette.color }]}>{label}</Text></View>;
}

function SearchField({ value, onChangeText, placeholder }: { value: string; onChangeText: (v: string) => void; placeholder: string }) {
  return (
    <View style={styles.searchField}>
      <Ionicons name="search-outline" size={18} color="#738198" />
      <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#9BA5B4" style={styles.searchFieldInput} />
    </View>
  );
}

function EmptyState({ title, body, icon }: { title: string; body: string; icon: keyof typeof Ionicons.glyphMap }) {
  return (
    <View style={styles.emptyState}>
      <Ionicons name={icon} size={32} color="#8DA0BD" />
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyBody}>{body}</Text>
    </View>
  );
}

function DateTile({ date, large = false }: { date: string; large?: boolean }) {
  const d = new Date(date);
  return (
    <View style={[styles.dateTile, large && styles.dateTileLarge]}>
      <Text style={styles.dateMonth}>{formatDate(date, { month: 'short' }).toUpperCase()}</Text>
      <Text style={[styles.dateNumber, large && styles.dateNumberLarge]}>{Number.isNaN(d.getTime()) ? '--' : d.getDate()}</Text>
      <Text style={styles.dateWeek}>{formatDate(date, { weekday: 'short' }).toUpperCase()}</Text>
    </View>
  );
}

function MainHome({
  profile,
  announcements,
  events,
  engagement,
  onNavigate,
  onNotification,
}: {
  profile: AlumniProfile;
  announcements: Announcement[];
  events: AlumniEvent[];
  engagement: EngagementSummary;
  onNavigate: (screen: Screen) => void;
  onNotification: () => void;
}) {
  const nextEvent = events.find((event) => event.status === 'upcoming');
  const latest = announcements[0];
  return (
    <ScrollView style={styles.pageBody} contentContainerStyle={styles.homeScrollContent} showsVerticalScrollIndicator={false}>
      <View style={styles.homeHero}>
        <View style={styles.homeBrandRow}>
          <Crest size={43} />
          <View style={styles.homeBrandText}>
            <BrandWordmark size={18} />
            <Text style={styles.brandSchool}>Columban College Inc.</Text>
          </View>
          <BellButton onPress={onNotification} />
        </View>
        <View style={styles.homeWelcome}>
          <Text style={styles.homeWelcomeOverline}>Welcome Back,</Text>
          <Text style={styles.homeWelcomeName}>{profile.first_name} {profile.middle_name ? `${profile.middle_name} ` : ''}{profile.last_name}!</Text>
          <Text style={styles.homeWelcomeSubtitle}>Stay Connected, Stay Columban.</Text>
        </View>
      </View>

      <View style={styles.homeContent}>
        {nextEvent ? (
          <Card style={styles.homeEventCard}>
            <View style={styles.homeCardHeading}>
              <Text style={styles.sectionTitle}>UPCOMING EVENT</Text>
              <Pressable onPress={() => onNavigate('events')} hitSlop={8}><Text style={styles.sectionAction}>View All Events</Text></Pressable>
            </View>
            <View style={styles.homeEventTop}>
              <DateTile date={nextEvent.event_date} />
              <View style={styles.homeEventDetails}>
                <Text style={styles.homeEventTitle}>{nextEvent.title}</Text>
                <Text style={styles.homeEventMeta}><Ionicons name="time-outline" size={13} color={MUTED} />  {formatTime(nextEvent.event_date)} onwards</Text>
                <Text style={styles.homeEventMeta} numberOfLines={1}><Ionicons name="location" size={13} color={NAVY} />  {nextEvent.venue}</Text>
              </View>
            </View>
            <View style={styles.homeEventFooter}>
              <Text style={styles.pointsHint}><Ionicons name="star" size={12} color="#D1A900" />  +50 Pts</Text>
              <Pressable onPress={() => onNavigate('events')} style={styles.primarySmallButton}><Text style={styles.primarySmallButtonText}>Register Now</Text></Pressable>
            </View>
          </Card>
        ) : <EmptyState title="No upcoming events" body="New alumni events will appear here." icon="calendar-outline" />}

        {latest ? (
          <Pressable onPress={() => onNavigate('announcements')}>
            <Card style={styles.homeAnnouncementCard}>
              <View style={styles.homeAnnouncementHeading}>
                <Text style={styles.sectionTitle}>ANNOUNCEMENT</Text>
                <Text style={styles.homeAnnouncementNew}>• New</Text>
              </View>
              <View style={styles.homeAnnouncementContent}>
                <View style={styles.homeAnnouncementIcon}><Ionicons name="megaphone" size={29} color={NAVY} /></View>
                <View style={styles.homeAnnouncementCopy}>
                  <Text style={styles.homeAnnouncementTitle} numberOfLines={2}>{latest.title}</Text>
                  <Text style={styles.homeAnnouncementBody} numberOfLines={2}>{latest.content}</Text>
                  <Text style={styles.eventTime}>{formatDate(latest.created_at, { month: 'long', day: 'numeric', year: 'numeric' })}</Text>
                  <Text style={styles.readMore}>View More Details  ›</Text>
                </View>
              </View>
            </Card>
          </Pressable>
        ) : <EmptyState title="No announcements" body="Updates from the Alumni Office will appear here." icon="megaphone-outline" />}

        <SectionTitle title="QUICK SERVICES" />
        <View style={styles.servicesGrid}>
          <ServiceTile icon="book-outline" title="Yearbook" subtitle="Availability" onPress={() => onNavigate('yearbook')} />
          <ServiceTile icon="briefcase-outline" title="Job" subtitle="Opportunities" onPress={() => onNavigate('jobs')} />
          <ServiceTile icon="call-outline" title="Contact" subtitle="Alumni Office" onPress={() => onNavigate('contact')} />
          <ServiceTile icon="medal-outline" title="Engagement" subtitle={`${engagement.total_points.toLocaleString()} pts`} onPress={() => onNavigate('engagement')} />
        </View>
      </View>
    </ScrollView>
  );
}

function ServiceTile({ icon, title, subtitle, onPress }: { icon: keyof typeof Ionicons.glyphMap; title: string; subtitle: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.serviceTile}>
      <Ionicons name={icon} size={28} color={NAVY} />
      <Text style={styles.serviceTileTitle}>{title}</Text>
      <Text style={styles.serviceTileSubtitle}>{subtitle}</Text>
    </Pressable>
  );
}

function AnnouncementsScreen({ announcements, onBack }: { announcements: Announcement[]; onBack: () => void }) {
  const [filter, setFilter] = useState('All');
  const [query, setQuery] = useState('');
  const filters = ['All', 'General', 'Events', 'Updates'];
  const visible = useMemo(() => announcements.filter((item) => {
    const text = `${item.title} ${item.content}`.toLowerCase();
    const category = /event|homecoming|motorcade|meeting/i.test(item.title) ? 'Events' : /update|notice|guideline|reminder|meet|greet/i.test(item.title) ? 'Updates' : 'General';
    return (filter === 'All' || filter === category) && text.includes(query.toLowerCase());
  }), [announcements, filter, query]);
  return (
    <View style={styles.flexPage}>
      <PageHeader title="Announcements" onBack={onBack} />
      <ScrollView style={styles.pageBody} contentContainerStyle={styles.listPageContent} showsVerticalScrollIndicator={false}>
        <SearchField value={query} onChangeText={setQuery} placeholder="Search announcements, events, updates..." />
        <View style={styles.filterRow}>
          {filters.map((item) => <Pressable key={item} onPress={() => setFilter(item)} style={[styles.filterChip, filter === item && styles.filterChipActive]}><Text style={[styles.filterChipText, filter === item && styles.filterChipTextActive]}>{item}</Text></Pressable>)}
        </View>
        {visible.map((item) => {
          const thumbnailSource = /annual|meeting/i.test(item.title) ? ANNOUNCEMENT_THUMBNAILS[0] : /meet.*greet/i.test(item.title) ? ANNOUNCEMENT_THUMBNAILS[1] : ANNOUNCEMENT_THUMBNAILS[2];
          const category = /event|homecoming|motorcade|meeting/i.test(item.title) ? 'Events' : /update|notice|guideline|reminder|meet|greet/i.test(item.title) ? 'Updates' : 'General';
          const tone = category === 'Events' ? 'blue' : category === 'Updates' ? 'purple' : 'green';
          return (
            <Card key={item.id} style={styles.announcementListCard}>
              <Image source={thumbnailSource} style={styles.announcementThumbnail} resizeMode="cover" />
              <View style={styles.announcementListCopy}>
                <View style={styles.announcementListMeta}><Pill label={category === 'Events' ? 'In Event' : category} tone={tone} /><Text style={styles.announcementDate}>{formatDate(item.created_at, { month: 'short', day: 'numeric', year: 'numeric' })}</Text></View>
                <Text style={styles.announcementListTitle}>{item.title}</Text>
                <Text style={styles.announcementListText} numberOfLines={3}>{item.content}</Text>
                <Pressable style={styles.announcementRead} onPress={() => Alert.alert(item.title, item.content)}><Text style={styles.announcementReadText}>Read News  ›</Text></Pressable>
              </View>
            </Card>
          );
        })}
        {!visible.length ? <EmptyState title="No announcements found" body="Try another category or search term." icon="megaphone-outline" /> : null}
        <Pressable style={styles.archiveButton} onPress={() => Alert.alert('Announcement Archive', 'You are viewing all announcements currently available in the app.')}><Ionicons name="archive-outline" size={16} color={NAVY} /><Text style={styles.archiveButtonText}>View Archive Announcements</Text></Pressable>
      </ScrollView>
    </View>
  );
}

function EventsScreen({ events, onRegister, onBack }: { events: AlumniEvent[]; onRegister: (id: string) => void; onBack: () => void }) {
  const [tab, setTab] = useState<'Upcoming' | 'Past Events'>('Upcoming');
  const [selected, setSelected] = useState<AlumniEvent | null>(null);
  const [query, setQuery] = useState('');
  const visible = events.filter((event) => (tab === 'Upcoming' ? event.status === 'upcoming' : event.status === 'past') && `${event.title} ${event.venue}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <View style={styles.flexPage}>
      <View style={styles.eventsHeader}>
        <PageHeader title="Events" subtitle="Columban College Inc." onBack={onBack} right={<BellButton onPress={() => Alert.alert('Notifications', 'You have no new event notifications.')} />} />
        <View style={styles.eventsHeaderControls}>
          <View style={styles.eventsTabs}>
            {(['Upcoming', 'Past Events'] as const).map((item) => (
              <Pressable key={item} onPress={() => setTab(item)} style={[styles.eventsTab, tab === item && styles.eventsTabActive]}>
                <Ionicons name={item === 'Upcoming' ? 'calendar' : 'time-outline'} size={14} color={tab === item ? NAVY : '#FFFFFF'} />
                <Text style={[styles.eventsTabText, tab === item && styles.eventsTabTextActive]}>{item}</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.eventsSearch}><Ionicons name="search-outline" size={16} color="#D4DEEF" /><TextInput value={query} onChangeText={setQuery} placeholder="Search events by title or venue..." placeholderTextColor="#D0D9E8" style={styles.eventsSearchInput} /></View>
        </View>
      </View>
      <ScrollView style={styles.pageBody} contentContainerStyle={styles.eventsListContent} showsVerticalScrollIndicator={false}>
        {visible.map((event) => (
          <EventListCard key={event.id} event={event} onPress={() => setSelected(event)} />
        ))}
        {!visible.length ? <EmptyState title="No events found" body="Published event schedules will appear here." icon="calendar-outline" /> : null}
        <Pressable onPress={() => setTab('Past Events')} style={styles.eventsArchiveButton}><Ionicons name="archive-outline" size={16} color={NAVY} /><Text style={styles.archiveButtonText}>View All Alumni Events Archive</Text></Pressable>
      </ScrollView>
      <Modal visible={Boolean(selected)} transparent animationType="fade" onRequestClose={() => setSelected(null)}>
        <View style={styles.modalShade}>
          <View style={styles.eventModal}>
            <Text style={styles.eventModalTitle}>Register for Event</Text>
            {selected ? (
              <View style={styles.eventModalDetails}>
                <DateTile date={selected.event_date} large />
                <View style={styles.eventModalCopy}>
                  <Text style={styles.eventModalName}>{selected.title}</Text>
                  <Text style={styles.eventModalMeta}><Ionicons name="time-outline" size={14} color={MUTED} />  {formatTime(selected.event_date)} onwards</Text>
                  <Text style={styles.eventModalMeta}><Ionicons name="location-outline" size={14} color={MUTED} />  {selected.venue}</Text>
                </View>
              </View>
            ) : null}
            <View style={styles.eventModalActions}>
              <Pressable onPress={() => setSelected(null)} style={styles.eventCancelButton}><Text style={styles.eventCancelText}>Cancel</Text></Pressable>
              <Pressable onPress={() => { if (selected) onRegister(selected.id); setSelected(null); }} style={styles.eventProceedButton}><Text style={styles.eventProceedText}>Proceed</Text></Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function EventListCard({ event, onPress }: { event: AlumniEvent; onPress: () => void }) {
  const registered = Boolean(event.registered);
  return (
    <Card style={styles.eventListCard}>
      <View style={styles.eventListTop}>
        <DateTile date={event.event_date} large />
        <View style={styles.eventListCopy}>
          <View style={styles.eventListMeta}><Pill label={registered ? 'Registered' : 'Registration Open'} tone={registered ? 'green' : 'green'} /><Text style={styles.eventPoints}>+20 Pts</Text></View>
          <Text style={styles.eventListTitle}>{event.title}</Text>
          <Text style={styles.eventListMetaText}><Ionicons name="time-outline" size={13} color={MUTED} />  {formatTime(event.event_date)} onwards</Text>
          <Text style={styles.eventListMetaText} numberOfLines={1}><Ionicons name="location" size={13} color={NAVY} />  {event.venue}</Text>
        </View>
      </View>
      <View style={styles.eventListBottom}>
        <Text style={styles.eventFootnote}><Ionicons name="checkmark-circle" size={13} color="#22A16A" />  {registered ? '+20 Pts Claimed' : 'Registration Open'}</Text>
        <Pressable onPress={onPress} style={[styles.eventActionButton, registered && styles.eventActionButtonGreen]}>
          <Text style={styles.eventActionButtonText}>{registered ? 'View Event Pass' : 'Register / Get Pass'}</Text>
        </Pressable>
      </View>
    </Card>
  );
}

function ProfileScreen({ profile, onSave, onBack }: { profile: AlumniProfile; onSave: (patch: Partial<AlumniProfile>) => Promise<void>; onBack: () => void }) {
  const [editing, setEditing] = useState(false);
  const [phone, setPhone] = useState(profile.contact_number || '');
  const [address, setAddress] = useState(profile.address || 'Olongapo City, Zambales');
  const [company, setCompany] = useState(profile.current_company || '');
  const [jobTitle, setJobTitle] = useState(profile.job_title || '');
  const [employment, setEmployment] = useState<string>(profile.employment_status || 'Employed');
  const fullName = [profile.first_name, profile.middle_name, profile.last_name].filter(Boolean).join(' ');
  return (
    <View style={styles.flexPage}>
      <PageHeader title="Profile" onBack={onBack} right={<Pressable onPress={() => setEditing((v) => !v)} hitSlop={8}><Text style={styles.headerEditText}>{editing ? 'Cancel' : 'Edit'}</Text></Pressable>} />
      <ScrollView style={styles.pageBody} contentContainerStyle={styles.profileContent} showsVerticalScrollIndicator={false}>
        <View style={styles.profileHero}>
          <View style={styles.profileAvatarWrap}>
            <View style={styles.profileAvatar}><Ionicons name="person" size={58} color={NAVY} /></View>
            <View style={styles.profileCamera}><Ionicons name="camera" size={13} color="#FFFFFF" /></View>
          </View>
          <Text style={styles.profileName}>{fullName}</Text>
          <Text style={styles.profileDegree}>{profile.degree_program}</Text>
          <View style={styles.profileContactList}>
            <View style={styles.profileContactRow}><Ionicons name="mail-outline" size={17} color={NAVY} /><Text style={styles.profileContactText}>{profile.email || 'juan.delacruz@gmail.com'}</Text></View>
            <View style={styles.profileContactRow}><Ionicons name="call-outline" size={17} color={NAVY} /><Text style={styles.profileContactText}>{profile.contact_number || '0912 456 6789'}</Text></View>
            <View style={styles.profileContactRow}><Ionicons name="location" size={17} color={NAVY} /><Text style={styles.profileContactText}>{profile.address || 'Olongapo City, Zambales'}</Text><Ionicons name="chevron-forward" size={16} color="#A2ACB9" /></View>
          </View>
        </View>
        {editing ? (
          <Card style={styles.profileEditCard}>
            <Text style={styles.profileSectionTitle}>Personal Information</Text>
            <ProfileEditField label="Mobile Number" value={phone} onChangeText={setPhone} />
            <ProfileEditField label="Address" value={address} onChangeText={setAddress} />
            <ProfileEditField label="Employment Status" value={employment} onChangeText={setEmployment} />
            <ProfileEditField label="Company" value={company} onChangeText={setCompany} />
            <ProfileEditField label="Job Title" value={jobTitle} onChangeText={setJobTitle} />
            <Pressable onPress={async () => { try { await onSave({ contact_number: phone, address, current_company: company, job_title: jobTitle, employment_status: employment as AlumniProfile['employment_status'] }); setEditing(false); Alert.alert('Profile updated', 'Your information has been saved.'); } catch { /* handled by updater */ } }} style={styles.profileSaveButton}><Text style={styles.profileSaveButtonText}>Save Changes</Text></Pressable>
          </Card>
        ) : null}
        <Card style={styles.profileMenuCard}>
          <Pressable onPress={() => setEditing(true)} style={styles.profileMenuRow}>
            <Ionicons name="person" size={24} color={NAVY} />
            <Text style={styles.profileMenuText}>Personal Information</Text>
            <Ionicons name="chevron-forward" size={18} color="#A5AFBC" />
          </Pressable>
          <Pressable onPress={() => Alert.alert('Education', `${profile.degree_program}\nYear Graduated: ${profile.batch_year}`)} style={styles.profileMenuRow}>
            <Ionicons name="school" size={24} color={NAVY} />
            <Text style={styles.profileMenuText}>Education</Text>
            <Ionicons name="chevron-forward" size={18} color="#A5AFBC" />
          </Pressable>
          <Pressable onPress={() => Alert.alert('Change Password', 'Use the password reset option for your registered email address.')} style={[styles.profileMenuRow, styles.profileMenuRowLast]}>
            <Ionicons name="lock-closed" size={23} color={NAVY} />
            <Text style={styles.profileMenuText}>Change Password</Text>
            <Ionicons name="chevron-forward" size={18} color="#A5AFBC" />
          </Pressable>
        </Card>
      </ScrollView>
    </View>
  );
}

function ProfileEditField({ label, value, onChangeText }: { label: string; value: string; onChangeText: (v: string) => void }) {
  return <View style={styles.profileEditField}><Text style={styles.profileEditLabel}>{label}</Text><TextInput value={value} onChangeText={onChangeText} style={styles.profileEditInput} /></View>;
}

function MessagesScreen({ messages, onSend, onBack }: { messages: ChatMessage[]; onSend: (body: string) => void; onBack: () => void }) {
  const [draft, setDraft] = useState('');
  const send = () => { const body = draft.trim(); if (!body) return; onSend(body); setDraft(''); };
  return (
    <View style={styles.flexPage}>
      <View style={styles.messagesHeader}>
        <View style={styles.messagesTopLine}>
          <Pressable onPress={onBack} style={styles.messageBack}><Ionicons name="chevron-back" size={24} color="#FFFFFF" /></Pressable>
          <View style={styles.officeAvatar}><Crest size={34} /></View>
          <View style={styles.messagesTitleCopy}><Text style={styles.messagesTitle}>Alumni Office Support</Text><Text style={styles.messagesSubtitle}>Columban College Inc. · Online</Text></View>
          <Pressable style={styles.messageInfo}><Ionicons name="information-circle-outline" size={22} color="#FFFFFF" /></Pressable>
        </View>
        <View style={styles.officeDetailsStrip}>
          <Text style={styles.officeDetailsLine}><Ionicons name="mail" size={12} color="#F6D43D" />  AlumniOffice@columban.edu.ph   ·   <Ionicons name="time" size={12} color="#F6D43D" />  Mon–Fri 8 AM–5 PM</Text>
          <Text style={styles.officeDetailsLine}><Ionicons name="call" size={12} color="#F6D43D" />  0912 456 6789   ·   <Ionicons name="location" size={12} color="#F6D43D" />  Olongapo City, Zambales</Text>
        </View>
      </View>
      <View style={styles.chatShortcuts}>
        {['General Inquiry', 'Alumni Events', 'Points Query', 'Documents'].map((item, i) => <Pressable key={item} onPress={() => setDraft(`${item}: `)} style={styles.chatShortcut}><Ionicons name={i === 0 ? 'chatbubble-ellipses' : i === 1 ? 'calendar' : i === 2 ? 'star' : 'document-text'} size={14} color={i === 2 ? '#D6AD00' : NAVY} /><Text style={styles.chatShortcutText}>{item}</Text></Pressable>)}
      </View>
      <ScrollView style={styles.chatScroll} contentContainerStyle={styles.chatScrollContent} showsVerticalScrollIndicator={false}>
        <Text style={styles.chatToday}>TODAY</Text>
        {messages.length ? messages.map((message) => {
          const mine = message.sender === 'alumni';
          return (
            <View key={message.id} style={[styles.chatMessageRow, mine ? styles.chatMessageRowMine : styles.chatMessageRowOffice]}>
              {!mine ? <View style={styles.chatOfficeBadge}><Crest size={28} /></View> : null}
              <View style={[styles.chatBubble, mine ? styles.chatBubbleMine : styles.chatBubbleOffice]}>
                {!mine ? <Text style={styles.chatSender}>Columban Alumni Office</Text> : null}
                <Text style={[styles.chatMessageText, mine && styles.chatMessageTextMine]}>{message.body}</Text>
                <Text style={[styles.chatMessageTime, mine && styles.chatMessageTimeMine]}>{formatTime(message.created_at)}</Text>
              </View>
            </View>
          );
        }) : <EmptyState title="Start a conversation" body="Send a message to the Alumni Office for assistance." icon="chatbubble-ellipses-outline" />}
      </ScrollView>
      <View style={styles.messageComposer}>
        <Pressable style={styles.attachButton} onPress={() => Alert.alert('Attachment', 'File attachments can be enabled when the backend upload service is configured.')}><Ionicons name="attach" size={22} color="#7E8A9C" /></Pressable>
        <TextInput value={draft} onChangeText={setDraft} placeholder="Write a message to Alumni Office..." placeholderTextColor="#9AA4B2" style={styles.messageComposerInput} multiline />
        <Pressable onPress={send} style={styles.messageSendButton}><Ionicons name="send" size={17} color="#FFFFFF" /></Pressable>
      </View>
    </View>
  );
}

function YearbookScreen({ yearbooks, profile, onBack }: { yearbooks: Yearbook[]; profile: AlumniProfile; onBack: () => void }) {
  const defaultBook = yearbooks.find((book) => book.batch_year === profile.batch_year) || yearbooks[0];
  const [selected, setSelected] = useState<Yearbook | undefined>(defaultBook);
  const [pickerOpen, setPickerOpen] = useState(false);
  const available = Boolean(selected?.is_available);
  const progress = available ? 100 : 80;
  return (
    <View style={styles.flexPage}>
      <PageHeader title="Yearbook Availability" onBack={onBack} />
      <ScrollView style={styles.pageBody} contentContainerStyle={styles.yearbookContent} showsVerticalScrollIndicator={false}>
        <Card style={styles.batchSelectCard}>
          <Text style={styles.batchSelectLabel}><Ionicons name="school" size={15} color={NAVY} />  Select Graduation Batch</Text>
          <Pressable onPress={() => setPickerOpen(true)} style={styles.batchSelectButton}>
            <Text style={styles.batchSelectValue} numberOfLines={1}>{selected ? (selected.is_available ? `Batch ${selected.batch_year} (BS Computer Science)` : `Batch ${selected.batch_year} (In Production + 80% + Paid)`) : 'Select your graduation batch'}</Text>
            <Ionicons name="chevron-down" size={17} color="#748197" />
          </Pressable>
        </Card>
        {selected ? (
          <>
            <Card style={styles.yearbookStatusCard}>
              <View style={styles.yearbookStatusHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.yearbookOverline}>OVERALL STATUS</Text>
                  <Text style={styles.yearbookStatusTitle}>{available ? 'Ready for Pickup' : 'Currently in Production'}</Text>
                </View>
                <View style={styles.yearbookStatusBadge}><Pill label="PAID" tone="green" /><Text style={styles.yearbookStatusSub}>{available ? 'Ready for Claim' : 'In Production'}</Text></View>
              </View>
              <View style={styles.verifiedStrip}>
                <View style={styles.verifiedIcon}><Ionicons name="checkmark" size={16} color="#FFFFFF" /></View>
                <View style={{ flex: 1 }}><Text style={styles.verifiedTitle}>Payment Verified</Text><Text style={styles.verifiedText}>Your yearbook request has been verified by the Alumni Office.</Text></View>
                <Text style={styles.verifiedDate}>08/2026</Text>
              </View>
              <View style={styles.productionHeading}><Text style={styles.productionTitle}><Ionicons name="bar-chart" size={15} color={NAVY} />  {available ? 'Batch Processing Progress' : 'Production Timeline'}</Text><Text style={styles.productionValue}>{progress}% Completed</Text></View>
              <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${progress}%` }]} /></View>
              {!available ? (
                <View style={styles.productionSteps}>
                  {['Submitted', 'Approved', 'In Prod.', 'Released'].map((item, index) => {
                    const done = index < 2;
                    const current = index === 2;
                    return <View key={item} style={styles.productionStep}><View style={[styles.productionStepIcon, done && styles.productionStepDone, current && styles.productionStepCurrent]}><Ionicons name={done ? 'checkmark' : current ? 'settings' : 'time-outline'} size={14} color={done ? '#FFFFFF' : current ? '#8A6500' : '#8E98A7'} /></View><Text style={styles.productionStepText}>{item}</Text></View>;
                  })}
                </View>
              ) : null}
              <View style={styles.yearbookDetailRows}>
                {!available ? (
                  <View style={styles.yearbookDetailRow}><Ionicons name="calendar-outline" size={17} color="#C79A13" /><View style={{ flex: 1 }}><Text style={styles.yearbookDetailTitle}>Expected Release Date</Text><Text style={styles.yearbookDetailText}>December 2026</Text></View></View>
                ) : null}
                <View style={styles.yearbookDetailRow}><Ionicons name="location-outline" size={17} color={NAVY} /><View style={{ flex: 1 }}><Text style={styles.yearbookDetailTitle}>Pickup Location</Text><Text style={styles.yearbookDetailText}>Alumni Office, Columban College Inc.</Text></View></View>
                {available ? (
                  <View style={styles.yearbookDetailRow}><Ionicons name="time-outline" size={17} color="#C79A13" /><View style={{ flex: 1 }}><Text style={styles.yearbookDetailTitle}>Office Hours</Text><Text style={styles.yearbookDetailText}>Monday to Friday · 8:00 AM – 5:00 PM</Text><Text style={styles.yearbookDetailText}>Please bring your alumni ID upon claiming.</Text></View></View>
                ) : null}
              </View>
            </Card>
            {available ? (
              <Card style={styles.yearbookNoticeCard}>
                <View style={styles.yearbookNoticeHead}><Text style={styles.yearbookNoticeTitle}><Ionicons name="clipboard-check" size={15} color="#D4A700" />  CLAIMING CHECKLIST &amp; GUIDELINES</Text></View>
                <Text style={styles.yearbookNoticeText}>●  Present your Columban Alumni ID or valid Government ID.</Text>
              </Card>
            ) : (
              <Card style={styles.yearbookNoticeCard}>
                <View style={styles.yearbookNoticeHead}><Text style={styles.yearbookNoticeTitle}><Ionicons name="notifications" size={15} color="#D4A700" />  RELEASE NOTIFICATIONS</Text><Pill label="SMS & PUSH ENABLED" tone="green" /></View>
                <Text style={styles.yearbookNoticeText}>•  Yearbook availability will be announced during the release schedule.</Text>
                <Text style={styles.yearbookNoticeText}>•  You will receive an in-app push notification when copies are ready.</Text>
              </Card>
            )}
          </>
        ) : <EmptyState title="No yearbook records" body="The Alumni Office has not added yearbook records yet." icon="book-outline" />}
      </ScrollView>
      <Modal visible={pickerOpen} transparent animationType="fade" onRequestClose={() => setPickerOpen(false)}>
        <View style={styles.modalShade}><View style={styles.pickerModal}><Text style={styles.eventModalTitle}>Select Graduation Batch</Text>{yearbooks.map((book) => <Pressable key={book.id} onPress={() => { setSelected(book); setPickerOpen(false); }} style={styles.pickerItem}><Text style={styles.pickerItemLabel}>Batch {book.batch_year}</Text><Pill label={book.is_available ? 'Ready for Pickup' : 'In Production'} tone={book.is_available ? 'green' : 'gold'} /></Pressable>)}<Pressable onPress={() => setPickerOpen(false)} style={styles.pickerClose}><Text style={styles.pickerCloseText}>Close</Text></Pressable></View></View>
      </Modal>
    </View>
  );
}

function EngagementScreen({ engagement, onBack, onRedeem }: { engagement: EngagementSummary; onBack: () => void; onRedeem: (id: string) => void }) {
  const [tab, setTab] = useState<'Activities' | 'Points History'>('Activities');
  const activities = [
    { icon: 'calendar' as const, title: 'Attend Events', detail: 'Participate in alumni activities', pts: '+50 pts', bg: '#FFF4D0' },
    { icon: 'person' as const, title: 'Update Your Profile', detail: 'Keep your information updated', pts: '+20 pts', bg: '#EAF1FC' },
    { icon: 'heart' as const, title: 'Volunteer or Join Outreach', detail: 'Participate in community programs', pts: '+25 pts', bg: '#FCEEF2' },
    { icon: 'clipboard' as const, title: 'Provide Feedback / Survey', detail: 'Help improve AlumniConnect', pts: '+30 pts', bg: '#E7F7F0' },
    { icon: 'ribbon' as const, title: 'Visit Alumni Office', detail: 'Participate in office activities', pts: '+15 pts', bg: '#EEF0FF' },
  ];
  const history = [
    { title: 'Attended 65th Alumni Night', date: 'Nov 21, 2026', points: '+50 pts' },
    { title: 'Updated profile information', date: 'Oct 18, 2026', points: '+20 pts' },
    { title: 'Participated in Alumni Activity', date: 'Sep 07, 2026', points: '+30 pts' },
  ];
  return (
    <View style={styles.flexPage}>
      <PageHeader title="Engagement Points" onBack={onBack} />
      <ScrollView style={styles.pageBody} contentContainerStyle={styles.engagementContent} showsVerticalScrollIndicator={false}>
        <View style={styles.engagementIntro}><View><Text style={styles.engagementIntroTitle}>EARN POINTS. MAKE AN IMPACT.</Text><Text style={styles.engagementIntroSub}>Engage in activities & earn rewards.</Text></View><Pill label="1st Place" tone="gold" /></View>
        <Card style={styles.pointsCard}>
          <View style={styles.pointsCardTop}>
            <View><Text style={styles.pointsOverline}>YOUR POINTS</Text><Text style={styles.pointsNumber}>{engagement.total_points.toLocaleString()}<Text style={styles.pointsUnit}> pts</Text></Text><Pill label={engagement.achievement_level} tone="gold" /></View>
            <View style={styles.pointsStar}><Ionicons name="star" size={36} color="#FFFFFF" /></View>
          </View>
          <View style={styles.pointsProgressHeader}><Text style={styles.pointsProgressLabel}>Next Tier: Platinum (3,000 pts)</Text><Text style={styles.pointsProgressLabel}>{Math.min(100, Math.floor(engagement.total_points / 3000 * 100))}%</Text></View>
          <View style={styles.pointsProgressTrack}><View style={[styles.pointsProgressFill, { width: `${Math.min(100, engagement.total_points / 3000 * 100)}%` }]} /></View>
          <View style={styles.pointsInfoStrip}><Ionicons name="information-circle" size={17} color={NAVY} /><Text style={styles.pointsInfoText}>Keep going! You're only {Math.max(0, 3000 - engagement.total_points).toLocaleString()} points away from Platinum Tier.</Text></View>
          <View style={styles.pointsCardActions}>
            <Pressable onPress={() => setTab('Activities')} style={[styles.pointsAction, tab === 'Activities' && styles.pointsActionActive]}><Ionicons name="trophy-outline" size={15} color={tab === 'Activities' ? NAVY : '#6E7B90'} /><Text style={[styles.pointsActionText, tab === 'Activities' && styles.pointsActionTextActive]}>How to Earn Points</Text></Pressable>
            <Pressable onPress={() => setTab('Points History')} style={[styles.pointsAction, tab === 'Points History' && styles.pointsActionActive]}><Ionicons name="time-outline" size={15} color={tab === 'Points History' ? NAVY : '#6E7B90'} /><Text style={[styles.pointsActionText, tab === 'Points History' && styles.pointsActionTextActive]}>Points History</Text></Pressable>
          </View>
        </Card>
        {tab === 'Activities' ? (
          <>
            <SectionTitle title="AVAILABLE ACTIVITIES" action="View All" onAction={() => Alert.alert('Available Activities', 'Activity point values are configured by the Alumni Office.')} />
            <Card style={styles.activityListCard}>
              {activities.map((item) => <View key={item.title} style={styles.activityListRow}><View style={[styles.activityListIcon, { backgroundColor: item.bg }]}><Ionicons name={item.icon} size={21} color={NAVY} /></View><View style={{ flex: 1 }}><Text style={styles.activityListTitle}>{item.title}</Text><Text style={styles.activityListDetail}>{item.detail}</Text></View><Pill label={item.pts} tone="blue" /></View>)}
            </Card>
            <SectionTitle title="BADGES EARNED" />
            <Card style={styles.activityListCard}>
              {engagement.badges.length ? engagement.badges.map((badge) => <View key={badge.id} style={styles.activityListRow}><View style={[styles.activityListIcon, { backgroundColor: '#FFF4D0' }]}><Ionicons name="ribbon" size={21} color="#B28A00" /></View><View style={{ flex: 1 }}><Text style={styles.activityListTitle}>{badge.badge_name}</Text><Text style={styles.activityListDetail}>{badge.description}</Text></View><Ionicons name="checkmark-circle" color="#1AA36B" size={18} /></View>) : <Text style={styles.pointsEmpty}>Badges you earn will appear here.</Text>}
            </Card>
            <SectionTitle title="REWARDS" />
            {engagement.rewards.map((reward) => <Card key={reward.id} style={styles.rewardRow}><View style={styles.rewardIcon}><Ionicons name="gift" size={22} color="#A47A00" /></View><View style={{ flex: 1 }}><Text style={styles.activityListTitle}>{reward.title}</Text><Text style={styles.activityListDetail}>{reward.description}</Text><Text style={styles.rewardCost}>{reward.points_cost.toLocaleString()} POINTS</Text></View><Pressable onPress={() => onRedeem(reward.id)} style={styles.rewardButton}><Text style={styles.rewardButtonText}>Redeem</Text></Pressable></Card>)}
          </>
        ) : (
          <Card style={styles.historyListCard}>{history.map((item) => <View key={item.title} style={styles.historyRow}><View style={styles.historyCheck}><Ionicons name="checkmark" size={13} color="#FFFFFF" /></View><View style={{ flex: 1 }}><Text style={styles.activityListTitle}>{item.title}</Text><Text style={styles.activityListDetail}>{item.date}</Text></View><Text style={styles.historyPoints}>{item.points}</Text></View>)}</Card>
        )}
        <Text style={styles.smallDisclaimer}>Point values and activity rules are sample values for preview. Final scoring rules must be approved by the Alumni Office.</Text>
      </ScrollView>
    </View>
  );
}

function JobsScreen({ jobs, onBack }: { jobs: JobOpportunity[]; onBack: () => void }) {
  const [filter, setFilter] = useState('All Jobs');
  const [query, setQuery] = useState('');
  const [selectedJob, setSelectedJob] = useState<JobOpportunity | null>(null);
  const filters = ['All Jobs', 'Full-Time', 'Staff / ADMIN', 'CCI JOBS'];
  const normalizedType = (type: string) => type.toLowerCase().replace(/[- ]/g, '');
  const referenceTags = (job: JobOpportunity) => job.tags || (/sales engineer/i.test(job.title) ? ['Civil Engineering'] : /it support/i.test(job.title) ? ['CCI Employee Qualified'] : /junior web developer/i.test(job.title) ? ['Remote-friendly', 'CCI'] : []);
  const visible = jobs.filter((job) => {
    const matchesFilter = filter === 'All Jobs'
      || (filter === 'Full-Time' && normalizedType(job.job_type) === 'fulltime')
      || (filter === 'Staff / ADMIN' && /support|staff|admin|assistant/i.test(`${job.title} ${job.company_name}`))
      || (filter === 'CCI JOBS' && (/columban college/i.test(job.company_name) || (job.tags || []).includes('CCI')));
    return matchesFilter && `${job.title} ${job.company_name} ${job.location}`.toLowerCase().includes(query.toLowerCase());
  });
  const apply = async (job: JobOpportunity) => {
    if (job.application_url) {
      try { await Linking.openURL(job.application_url); } catch { Alert.alert('Unable to open link', 'Please try again later.'); }
    } else if (job.contact_email) {
      try { await Linking.openURL(`mailto:${job.contact_email}?subject=${encodeURIComponent(`Application: ${job.title}`)}`); } catch { Alert.alert('Contact employer', job.contact_email); }
    } else Alert.alert('Application details', 'Please contact the employer through the Alumni Office.');
  };
  return (
    <View style={styles.flexPage}>
      <PageHeader title="Job Opportunities" subtitle="Build your career with AlumniConnect" onBack={onBack} right={<View style={styles.jobsHeaderAction}><Ionicons name="options-outline" size={18} color={NAVY} /></View>} />
      <ScrollView style={styles.pageBody} contentContainerStyle={styles.jobsContent} showsVerticalScrollIndicator={false}>
        <SearchField value={query} onChangeText={setQuery} placeholder="Search job title, company or skills..." />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.jobFilterRow}>
          {filters.map((item) => <Pressable key={item} onPress={() => setFilter(item)} style={[styles.jobFilterChip, filter === item && styles.jobFilterChipActive]}><Text style={[styles.jobFilterChipText, filter === item && styles.jobFilterChipTextActive]}>{item}</Text></Pressable>)}
        </ScrollView>
        {visible.map((job, index) => (
          <Card key={job.id} style={styles.jobCard}>
            <View style={styles.jobCardTop}>
              <View style={[styles.companyMonogram, index === 0 ? styles.companyPurple : index === 1 ? styles.companyNavy : styles.companyCyan]}><Text style={styles.companyMonogramText}>{/columban college/i.test(job.company_name) ? 'CCI' : job.company_name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</Text></View>
              <View style={styles.jobCardCopy}><Text style={styles.jobTitle}>{job.title}</Text><Text style={styles.jobCompany}>{job.company_name}</Text></View>
              <Pressable onPress={() => Alert.alert('Save Job', 'Job bookmarking can be enabled after adding a saved_jobs table.')}><Ionicons name="bookmark-outline" size={20} color="#A0AABA" /></Pressable>
            </View>
            <Text style={styles.jobLocation}><Ionicons name="location-outline" size={14} color="#8A96A7" />  {job.location || 'Location not specified'}</Text>
            <View style={styles.jobTags}><Pill label={job.job_type} tone="green" />{referenceTags(job).map((tag) => <Pill key={tag} label={tag} tone="purple" />)}</View>
            <View style={styles.jobFooter}><Text style={styles.jobPosted}>Posted 2 days ago</Text><Pressable onPress={() => setSelectedJob(job)} style={styles.viewJobButton}><Text style={styles.viewJobText}>View Details  ›</Text></Pressable></View>
          </Card>
        ))}
        {!visible.length ? <EmptyState title="No job opportunities found" body="Try a different job category or search term." icon="briefcase-outline" /> : null}
      </ScrollView>
      <Modal visible={Boolean(selectedJob)} transparent animationType="slide" onRequestClose={() => setSelectedJob(null)}>
        <View style={styles.modalShade}>
          <View style={styles.jobDetailsModal}>
            <View style={styles.modalHandle} />
            <View style={styles.jobModalTitleRow}><Text style={styles.eventModalTitle}>{selectedJob?.title}</Text><Pressable onPress={() => setSelectedJob(null)}><Ionicons name="close" size={22} color={MUTED} /></Pressable></View>
            {selectedJob ? <>
              <Text style={styles.jobModalCompany}>{selectedJob.company_name}</Text>
              <Image source={require('./src/assets/job-posting-sample.png')} style={styles.jobPosterImage} resizeMode="contain" />
              <Text style={styles.jobModalDescription}>{selectedJob.description}</Text>
              <Text style={styles.jobModalMeta}><Ionicons name="location-outline" size={15} color={MUTED} />  {selectedJob.location}</Text>
              {selectedJob.contact_email ? <Text style={styles.jobModalMeta}><Ionicons name="mail-outline" size={15} color={MUTED} />  {selectedJob.contact_email}</Text> : null}
              <Pressable onPress={() => apply(selectedJob)} style={styles.jobApplyButton}><Text style={styles.jobApplyText}>Apply / Contact Employer</Text></Pressable>
              <Text style={styles.smallDisclaimer}>The attached job notice is a sample visual from the supplied reference.</Text>
            </> : null}
          </View>
        </View>
      </Modal>
    </View>
  );
}

function ContactScreen({ onBack }: { onBack: () => void }) {
  const email = 'AlumniOffice@columban.edu.ph';
  const phone = '0912 456 6789';
  return (
    <View style={styles.flexPage}>
      <PageHeader title="Contact Alumni Office" onBack={onBack} />
      <ScrollView style={styles.pageBody} contentContainerStyle={styles.contactContent} showsVerticalScrollIndicator={false}>
        <View style={styles.contactHero}>
          <View style={styles.contactAvatar}><Ionicons name="headset" size={52} color={NAVY} /></View>
          <Text style={styles.contactHeroTitle}>We are here to help!</Text>
          <Text style={styles.contactHeroSubtitle}>Reach out to the Alumni Office for any inquiries.</Text>
        </View>
        <View style={styles.contactDetails}>
          <Pressable onPress={() => Linking.openURL(`mailto:${email}`)} style={styles.contactInfoRow}><Ionicons name="mail" size={21} color={NAVY} /><Text style={styles.contactInfoText}>{email}</Text></Pressable>
          <Pressable onPress={() => Linking.openURL(`tel:${phone.replace(/\s/g, '')}`)} style={styles.contactInfoRow}><Ionicons name="call" size={21} color={NAVY} /><Text style={styles.contactInfoText}>{phone}</Text></Pressable>
          <View style={styles.contactInfoRow}><Ionicons name="location" size={21} color={NAVY} /><Text style={styles.contactInfoText}>Olongapo City, Zambales</Text></View>
          <View style={styles.contactInfoRow}><Ionicons name="time-outline" size={21} color={NAVY} /><View><Text style={styles.contactInfoText}>Monday to Friday</Text><Text style={styles.contactInfoText}>8:00 AM – 5:00 PM</Text></View></View>
        </View>
        <Text style={styles.contactUs}>Contact Us.</Text>
      </ScrollView>
    </View>
  );
}

function MoreScreen({ onNavigate, onLogout }: { onNavigate: (screen: Screen) => void; onLogout: () => void }) {
  const items: { title: string; icon: keyof typeof Ionicons.glyphMap; target: Screen }[] = [
    { title: 'Profile', icon: 'person-outline', target: 'profile' },
    { title: 'Yearbook Availability', icon: 'book-outline', target: 'yearbook' },
    { title: 'Job Opportunities', icon: 'briefcase-outline', target: 'jobs' },
    { title: 'Contact Alumni Office', icon: 'call-outline', target: 'contact' },
    { title: 'Settings', icon: 'settings-outline', target: 'settings' },
    { title: 'About Us', icon: 'information-circle-outline', target: 'about' },
    { title: 'Privacy Policy', icon: 'shield-checkmark-outline', target: 'privacy' },
  ];
  return (
    <View style={styles.morePage}>
      <View style={styles.moreBlueArea}>
        <Pressable onPress={() => onNavigate('home')} style={styles.moreClose}><Ionicons name="close" size={24} color="#FFFFFF" /></Pressable>
        <View style={styles.moreBrandRow}><Crest size={52} /><View><BrandWordmark size={20} /><Text style={styles.brandSchool}>Columban College Inc.</Text></View></View>
        <View style={styles.moreMenu}>
          {items.map((item, index) => <Pressable key={item.target} onPress={() => onNavigate(item.target)} style={[styles.moreMenuItem, index === 4 && styles.moreMenuDivider]}><Ionicons name={item.icon} size={21} color="#E0E8F5" /><Text style={[styles.moreMenuText, item.target === 'privacy' && { marginBottom: 0 }]}>{item.title}</Text>{item.target === 'privacy' ? null : null}</Pressable>)}
          <Pressable onPress={onLogout} style={styles.logoutMenuItem}><Ionicons name="log-out-outline" size={20} color="#E16B70" /><Text style={styles.logoutMenuText}>Logout</Text></Pressable>
        </View>
      </View>
      <View style={styles.moreWhiteFooter}>
        <Image source={require('./src/assets/church-motto-reference.png')} style={styles.churchMottoImage} resizeMode="contain" />
      </View>
    </View>
  );
}

function SettingsScreen({ onBack }: { onBack: () => void }) {
  const [push, setPush] = useState(true);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [eventReminders, setEventReminders] = useState(true);
  const rows = [
    { title: 'Push Notifications', description: 'Receive announcements and important alerts', value: push, set: setPush },
    { title: 'Email Notifications', description: 'Receive account and service updates by email', value: emailAlerts, set: setEmailAlerts },
    { title: 'Event Reminders', description: 'Get reminders about upcoming alumni events', value: eventReminders, set: setEventReminders },
  ];
  return (
    <View style={styles.flexPage}>
      <PageHeader title="Settings" onBack={onBack} />
      <ScrollView style={styles.pageBody} contentContainerStyle={styles.settingsContent}>
        <Text style={styles.settingsGroupTitle}>NOTIFICATIONS</Text>
        <Card style={styles.settingsCard}>{rows.map((row) => <View key={row.title} style={styles.settingRow}><View style={{ flex: 1 }}><Text style={styles.settingTitle}>{row.title}</Text><Text style={styles.settingDescription}>{row.description}</Text></View><Pressable onPress={() => row.set(!row.value)} style={[styles.toggleTrack, row.value && styles.toggleTrackOn]}><View style={[styles.toggleThumb, row.value && styles.toggleThumbOn]} /></Pressable></View>)}</Card>
        <Text style={styles.settingsGroupTitle}>ACCOUNT</Text>
        <Card style={styles.settingsCard}><Pressable style={styles.settingLink} onPress={() => Alert.alert('Change Password', 'Use your registered email address to reset your password.')}><Text style={styles.settingTitle}>Change Password</Text><Ionicons name="chevron-forward" size={18} color={MUTED} /></Pressable><Pressable style={styles.settingLink}><Text style={styles.settingTitle}>Account Information</Text><Ionicons name="chevron-forward" size={18} color={MUTED} /></Pressable></Card>
      </ScrollView>
    </View>
  );
}

function CloseHeader({ title, onClose }: { title: string; onClose: () => void }) {
  return <View style={styles.closeHeader}><Text style={styles.closeHeaderTitle}>{title}</Text><Pressable onPress={onClose} hitSlop={10}><Ionicons name="close" size={22} color="#FFFFFF" /></Pressable></View>;
}

function PrivacyScreen({ onBack }: { onBack: () => void }) {
  return (
    <View style={styles.flexPage}>
      <CloseHeader title="Privacy Policy" onClose={onBack} />
      <ScrollView style={styles.pageBody} contentContainerStyle={styles.policyContent}>
        <Text style={styles.policyTitle}>Privacy Policy</Text>
        <Text style={styles.policyUpdated}>Last Updated: July 28, 2026</Text>
        <Text style={styles.policyParagraph}>AlumniConnect is committed to protecting your personal information. This policy explains how we collect, use, and protect your information when you use the AlumniConnect application.</Text>
        <Text style={styles.policyHeading}>1. Information We Collect</Text>
        <Text style={styles.policyParagraph}>We may collect the following types of information: personal and educational details provided during registration, contact information, employment information, and information related to your use of alumni services.</Text>
        <Text style={styles.policyHeading}>Personal & Educational Details</Text>
        <Text style={styles.policyParagraph}>When you register, create an account, or update your profile, we may collect information such as your full name, gender, student ID (for verification), employment status, contact phone number, and mailing address.</Text>
        <Text style={styles.policyHeading}>2. How We Use Information</Text>
        <Text style={styles.policyParagraph}>Your information helps maintain accurate alumni records, provide institutional announcements, share event schedules and job opportunities, and show yearbook availability.</Text>
        <Text style={styles.policyHeading}>3. Data Protection</Text>
        <Text style={styles.policyParagraph}>Access is controlled through authentication and role-based permissions. Alumni can manage their own profiles while authorized personnel maintain institutional records and content.</Text>
      </ScrollView>
    </View>
  );
}

function AboutScreen({ onBack }: { onBack: () => void }) {
  return (
    <View style={styles.flexPage}>
      <CloseHeader title="About Us" onClose={onBack} />
      <ScrollView style={styles.pageBody} contentContainerStyle={styles.aboutContent}>
        <Text style={styles.aboutText}>Welcome to Alumni Connect, Inc. Alumni & External Affairs Office. We are devoted to building strong, lifelong relationships with our alumni and external partners to support the college's mission and vision.</Text>
        <Text style={styles.aboutText}>Our office fosters engagement through networking, events, and collaborative opportunities, ensuring that our alumni remain trusted and valued community.</Text>
        <Text style={styles.aboutText}>We aim to celebrate our alumni's achievements by featuring their success stories and partnerships that drive institutional growth.</Text>
      </ScrollView>
    </View>
  );
}

function NotificationModal({ visible, onClose, onView }: { visible: boolean; onClose: () => void; onView: () => void }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.notificationOverlay} onPress={onClose}>
        <Pressable style={styles.notificationCard} onPress={() => undefined}>
          <View style={styles.notificationHeader}><Text style={styles.notificationUnread}>UNREAD ALERT</Text><Pressable onPress={onClose}><Ionicons name="close" size={17} color={MUTED} /></Pressable></View>
          <View style={styles.notificationRow}><View style={styles.notificationMedal}><Ionicons name="trophy" size={19} color="#B58A00" /></View><View style={{ flex: 1 }}><Text style={styles.notificationTitle}>Points Awarded!</Text><Text style={styles.notificationPoints}>+50 PTS</Text></View></View>
          <Text style={styles.notificationBody}>You earned engagement points for your recent alumni activity.</Text>
          <Pressable onPress={onView} style={styles.notificationViewButton}><Text style={styles.notificationViewText}>View Detailed Notification</Text></Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [busy, setBusy] = useState(false);
  const [screen, setScreen] = useState<Screen>('home');
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [screenStack, setScreenStack] = useState<Screen[]>([]);
  const [profile, setProfile] = useState<AlumniProfile>(DEMO_PROFILE);
  const [announcements, setAnnouncements] = useState<Announcement[]>(DEMO_ANNOUNCEMENTS);
  const [events, setEvents] = useState<AlumniEvent[]>(DEMO_EVENTS);
  const [jobs, setJobs] = useState<JobOpportunity[]>(DEMO_JOBS);
  const [yearbooks, setYearbooks] = useState<Yearbook[]>(DEMO_YEARBOOKS);
  const [engagement, setEngagement] = useState<EngagementSummary>(DEMO_ENGAGEMENT);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [notificationVisible, setNotificationVisible] = useState(false);
  const token = session?.access_token;
  const authenticated = Boolean(session);

  useEffect(() => {
    let alive = true;
    async function restoreSession() {
      if (!supabase) { setCheckingSession(false); return; }
      try {
        const { data } = await supabase.auth.getSession();
        if (alive) setSession(data.session);
      } catch (error) {
        console.warn('Session restore failed:', error);
      } finally {
        if (alive) setCheckingSession(false);
      }
    }
    restoreSession();
    const { data: listener } = supabase?.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setCheckingSession(false);
    }) ?? { data: { subscription: { unsubscribe: () => undefined } } };
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    let alive = true;
    async function loadData() {
      setDataLoading(true);
      try {
        const [nextProfile, nextAnnouncements, nextEvents, nextJobs, nextYearbooks, nextEngagement, nextMessages] = await Promise.all([
          loadProfile(token), loadAnnouncements(token), loadEvents(token), loadJobs(token), loadYearbooks(token), loadEngagement(token), loadMessages(token),
        ]);
        if (!alive) return;
        setProfile(nextProfile);
        setAnnouncements(nextAnnouncements);
        setEvents(nextEvents);
        setJobs(nextJobs);
        setYearbooks(nextYearbooks);
        setEngagement(nextEngagement);
        setMessages(nextMessages);
      } catch (error) {
        console.warn('Unable to load AlumniConnect data:', error);
      } finally {
        if (alive) setDataLoading(false);
      }
    }
    loadData();
    return () => { alive = false; };
  }, [authenticated, token]);

  const navigate = (next: Screen) => {
    if (MAIN_TABS.some((tab) => tab.key === next)) {
      setActiveTab(next as MainTab);
      setScreenStack([]);
      setScreen(next);
      return;
    }
    setScreenStack((current) => [...current, screen]);
    if (next === 'announcements') setActiveTab('feeds');
    setScreen(next);
  };
  const back = () => {
    const previous = screenStack.length ? screenStack[screenStack.length - 1] : 'home';
    setScreenStack((current) => current.slice(0, -1));
    if (MAIN_TABS.some((tab) => tab.key === previous)) setActiveTab(previous as MainTab);
    setScreen(previous);
  };

  const login = async (identifier: string, password: string, mode: 'username' | 'name') => {
    if (!supabase) { Alert.alert('Supabase is not configured', 'Add Supabase credentials to mobile-app/.env before signing in.'); return; }
    setBusy(true);
    try {
      if (mode === 'name' || !identifier.includes('@')) {
        const loginSession = await loginUsingIdentifier(identifier, password);
        const { data, error } = await supabase.auth.setSession(loginSession);
        if (error) throw error;
        setSession(data.session);
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email: identifier, password });
        if (error) throw error;
        setSession(data.session);
      }
      setActiveTab('home');
      setScreenStack([]);
      setScreen('home');
    } catch (error) {
      Alert.alert('Unable to sign in', error instanceof Error ? error.message : 'Check your credentials and try again.');
    } finally { setBusy(false); }
  };

  const register = async ({ email, password, profile: registrationProfile }: RegisterPayload) => {
    if (!supabase) { Alert.alert('Supabase is not configured', 'Add Supabase credentials to mobile-app/.env before creating accounts.'); return; }
    setBusy(true);
    try {
      const { data, error } = await supabase.auth.signUp({ email, password, options: { data: registrationProfile } });
      if (error) throw error;
      if (data.session) { setSession(data.session); setScreen('home'); setActiveTab('home'); }
      else Alert.alert('Check your email', 'Your account was created. Confirm your email address, then sign in.');
    } catch (error) {
      Alert.alert('Registration failed', error instanceof Error ? error.message : 'Please check your details and try again.');
    } finally { setBusy(false); }
  };

  const logout = async () => {
    try { await supabase?.auth.signOut(); } catch (error) { console.warn('Sign out failed:', error); }
    setSession(null);
    setActiveTab('home');
    setScreenStack([]);
    setScreen('home');
  };

  const updateProfile = async (patch: Partial<AlumniProfile>) => {
    try {
      const updated = await saveProfile(patch, token);
      setProfile((current) => ({ ...current, ...updated, ...patch }));
    } catch (error) {
      Alert.alert('Profile not saved', error instanceof Error ? error.message : 'Please try again.');
      throw error;
    }
  };
  const redeemReward = async (rewardId: string) => {
    try { await requestRewardRedemption(rewardId, token); Alert.alert('Redemption request sent', 'Your reward request has been submitted to the Alumni Office.'); }
    catch (error) { Alert.alert('Unable to request reward', error instanceof Error ? error.message : 'Please check your points and try again.'); }
  };
  const registerEvent = async (id: string) => {
    try {
      await registerForEvent(id, token);
      setEvents((current) => current.map((event) => event.id === id ? { ...event, registered: true } : event));
      Alert.alert('Registration received', 'Your event registration has been recorded.');
    } catch (error) { Alert.alert('Unable to register', error instanceof Error ? error.message : 'Please try again later.'); }
  };
  const postMessage = async (body: string) => {
    const localMessage: ChatMessage = { id: `local-${Date.now()}`, body, sender: 'alumni', created_at: new Date().toISOString() };
    setMessages((current) => [...current, localMessage]);
    try { await sendMessage(body, token); }
    catch (error) { Alert.alert('Message not synced', error instanceof Error ? error.message : 'The message is shown locally only.'); }
  };

  if (checkingSession) {
    return <SafeAreaProvider><SafeAreaView style={styles.loadingPage} edges={['top', 'bottom']}><StatusBar hidden /><Crest size={84} /><BrandWordmark size={24} /><Text style={styles.loadingSub}>Preparing your alumni community…</Text></SafeAreaView></SafeAreaProvider>;
  }

  if (!authenticated) {
    return <SafeAreaProvider><AuthScreen onLogin={login} onRegister={register} busy={busy} /></SafeAreaProvider>;
  }

  const showBottomNav = !['more', 'privacy', 'about'].includes(screen);
  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.appRoot} edges={['left', 'right', 'bottom']}>
        <StatusBar hidden />
        <View style={styles.mainContent}>
          {screen === 'home' ? <MainHome profile={profile} announcements={announcements} events={events} engagement={engagement} onNavigate={navigate} onNotification={() => setNotificationVisible(true)} /> : null}
          {screen === 'feeds' || screen === 'announcements' ? <AnnouncementsScreen announcements={announcements} onBack={back} /> : null}
          {screen === 'events' ? <EventsScreen events={events} onRegister={registerEvent} onBack={back} /> : null}
          {screen === 'profile' ? <ProfileScreen profile={profile} onSave={updateProfile} onBack={back} /> : null}
          {screen === 'messages' ? <MessagesScreen messages={messages} onSend={postMessage} onBack={back} /> : null}
          {screen === 'more' ? <MoreScreen onNavigate={navigate} onLogout={logout} /> : null}
          {screen === 'yearbook' ? <YearbookScreen yearbooks={yearbooks} profile={profile} onBack={back} /> : null}
          {screen === 'engagement' ? <EngagementScreen engagement={engagement} onBack={back} onRedeem={redeemReward} /> : null}
          {screen === 'jobs' ? <JobsScreen jobs={jobs} onBack={back} /> : null}
          {screen === 'contact' ? <ContactScreen onBack={back} /> : null}
          {screen === 'settings' ? <SettingsScreen onBack={back} /> : null}
          {screen === 'privacy' ? <PrivacyScreen onBack={back} /> : null}
          {screen === 'about' ? <AboutScreen onBack={back} /> : null}
          {dataLoading ? <View style={styles.syncBanner}><Ionicons name="sync-outline" size={13} color={NAVY} /><Text style={styles.syncText}>Syncing information…</Text></View> : null}
        </View>
        {showBottomNav ? <BottomNavigation active={activeTab} onNavigate={navigate} /> : null}
        <NotificationModal visible={notificationVisible} onClose={() => setNotificationVisible(false)} onView={() => { setNotificationVisible(false); navigate('engagement'); }} />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  appRoot: { flex: 1, backgroundColor: '#FFFFFF' },
  mainContent: { flex: 1, backgroundColor: '#FFFFFF' },
  flexPage: { flex: 1, backgroundColor: '#FFFFFF' },
  pageBody: { flex: 1, backgroundColor: BG },
  loadingPage: { flex: 1, backgroundColor: NAVY, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingSub: { color: '#D7E1F0', fontSize: 12 },
  crestRing: { backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: '#E1E6ED', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  brandWordmark: { color: '#FFFFFF', fontWeight: '900', letterSpacing: -0.65 },
  brandSchool: { color: '#D8E2F2', fontSize: 10, marginTop: -1 },

  pageHeader: { height: 65, backgroundColor: NAVY, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center' },
  headerSide: { width: 40, alignItems: 'flex-start', justifyContent: 'center' },
  headerSideRight: { alignItems: 'flex-end' },
  headerTitleWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  pageHeaderTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '800', textAlign: 'center' },
  pageHeaderSubtitle: { color: '#D7E1F0', fontSize: 9, marginTop: 2 },
  headerEditText: { color: GOLD, fontSize: 13, fontWeight: '800' },
  bellButton: { width: 33, height: 36, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  bellDot: { width: 8, height: 8, borderRadius: 5, backgroundColor: GOLD, position: 'absolute', right: 4, top: 3 },
  bottomNavigation: { height: 63, backgroundColor: NAVY, borderTopWidth: 1, borderTopColor: '#1C4C92', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: 7 },
  bottomNavigationItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  bottomNavigationLabel: { color: '#D1DCEC', fontSize: 10, fontWeight: '600' },
  bottomNavigationLabelActive: { color: '#FFFFFF', fontWeight: '800' },
  card: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E7EBF1', borderRadius: 16, padding: 14, shadowColor: '#1B3154', shadowOpacity: 0.045, shadowRadius: 7, shadowOffset: { width: 0, height: 3 }, elevation: 1 },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 5, marginBottom: 10 },
  sectionTitle: { color: NAVY, fontSize: 12, fontWeight: '900', letterSpacing: 0.45 },
  sectionAction: { color: '#2C5696', fontSize: 10, fontWeight: '800' },
  pill: { alignSelf: 'flex-start', borderRadius: 14, paddingHorizontal: 8, paddingVertical: 4 },
  pillText: { fontSize: 9, fontWeight: '800' },
  searchField: { height: 43, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E2E6ED', borderRadius: 11, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 9 },
  searchFieldInput: { flex: 1, color: INK, fontSize: 12, paddingVertical: 0 },
  filterRow: { flexDirection: 'row', gap: 8, marginTop: 14, marginBottom: 13 },
  filterChip: { minHeight: 30, borderRadius: 17, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E8EBF0', paddingHorizontal: 15, alignItems: 'center', justifyContent: 'center' },
  filterChipActive: { backgroundColor: GOLD, borderColor: GOLD },
  filterChipText: { color: '#5F6C80', fontSize: 10, fontWeight: '700' },
  filterChipTextActive: { color: NAVY, fontWeight: '900' },
  emptyState: { alignItems: 'center', paddingVertical: 34, paddingHorizontal: 20, gap: 7 },
  emptyTitle: { color: NAVY, fontSize: 14, fontWeight: '800' },
  emptyBody: { color: MUTED, fontSize: 11, textAlign: 'center', lineHeight: 17 },
  syncBanner: { position: 'absolute', zIndex: 20, top: 8, alignSelf: 'center', backgroundColor: '#FFF7D7', borderRadius: 16, minHeight: 28, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 6 },
  syncText: { color: NAVY, fontSize: 10, fontWeight: '700' },

  // Home dashboard
  homeScrollContent: { paddingBottom: 22, backgroundColor: '#FFFFFF' },
  homeHero: { backgroundColor: NAVY, minHeight: 264, borderBottomLeftRadius: 36, borderBottomRightRadius: 36, paddingTop: 10, paddingHorizontal: 18, paddingBottom: 48 },
  homeBrandRow: { height: 57, flexDirection: 'row', alignItems: 'center', gap: 9 },
  homeBrandText: { flex: 1 },
  homeWelcome: { marginTop: 13, marginLeft: 4 },
  homeWelcomeOverline: { color: '#E9EFF8', fontSize: 11, fontWeight: '500' },
  homeWelcomeName: { color: GOLD, fontSize: 23, fontWeight: '900', marginTop: 3, letterSpacing: -0.35 },
  homeWelcomeSubtitle: { color: '#D9E3F2', fontSize: 11, marginTop: 4 },
  homeContent: { paddingHorizontal: 17, marginTop: -31, backgroundColor: 'transparent' },
  homeEventCard: { padding: 13, borderRadius: 15, marginBottom: 14 },
  homeCardHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 9 },
  homeEventTop: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  dateTile: { width: 58, height: 72, borderRadius: 11, backgroundColor: '#FFFBE9', borderWidth: 1.5, borderColor: '#F2D75A', alignItems: 'center', justifyContent: 'center' },
  dateTileLarge: { width: 60, height: 75 },
  dateMonth: { color: NAVY, fontSize: 10, fontWeight: '900' },
  dateNumber: { color: NAVY, fontSize: 26, fontWeight: '900', lineHeight: 29 },
  dateNumberLarge: { fontSize: 27, lineHeight: 30 },
  dateWeek: { color: '#7D8797', fontSize: 9, fontWeight: '800' },
  homeEventDetails: { flex: 1 },
  eventMetaLine: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  eventTime: { color: '#8A96A8', fontSize: 9 },
  homeEventTitle: { color: INK, fontSize: 15, fontWeight: '900', marginBottom: 5 },
  homeEventMeta: { color: '#67758A', fontSize: 10, lineHeight: 16 },
  homeEventFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 },
  pointsHint: { color: '#B28A00', fontSize: 10, fontWeight: '800' },
  primarySmallButton: { minHeight: 33, paddingHorizontal: 14, backgroundColor: NAVY, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  primarySmallButtonText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
  homeAnnouncementCard: { padding: 13, marginBottom: 16 },
  homeAnnouncementHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 9 },
  homeAnnouncementNew: { color: '#D0AE00', fontSize: 10, fontWeight: '800' },
  homeAnnouncementContent: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  homeAnnouncementIcon: { width: 48, height: 55, borderRadius: 11, backgroundColor: '#FFF7D9', alignItems: 'center', justifyContent: 'center' },
  homeAnnouncementCopy: { flex: 1 },
  homeAnnouncementTitle: { color: INK, fontSize: 12, fontWeight: '900', marginTop: 6, lineHeight: 16 },
  homeAnnouncementBody: { color: '#7A879A', fontSize: 10, lineHeight: 15, marginTop: 4 },
  readMore: { color: '#315A9A', fontSize: 10, fontWeight: '800', marginTop: 7 },
  servicesGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-start', gap: 10, paddingBottom: 15 },
  serviceTile: { width: '31.5%', minHeight: 90, borderRadius: 13, borderWidth: 1, borderColor: '#E6EAF0', backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 7, paddingVertical: 12, shadowColor: '#102A53', shadowOpacity: 0.035, shadowRadius: 5, elevation: 1 },
  serviceTileTitle: { color: NAVY, fontSize: 11, fontWeight: '800', marginTop: 8, textAlign: 'center' },
  serviceTileSubtitle: { color: '#7C889A', fontSize: 9, marginTop: 2, textAlign: 'center' },

  // Announcements
  listPageContent: { padding: 16, paddingBottom: 25 },
  announcementListCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 12, marginBottom: 12 },
  announcementThumbnail: { width: 75, height: 84, borderRadius: 9, backgroundColor: '#F3F6FA' },
  announcementListCopy: { flex: 1 },
  announcementListMeta: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  announcementDate: { color: '#929DAE', fontSize: 9 },
  announcementListTitle: { color: INK, fontSize: 13, fontWeight: '900', marginTop: 6, lineHeight: 17 },
  announcementListText: { color: '#6F7D91', fontSize: 10, lineHeight: 15, marginTop: 4 },
  announcementRead: { alignSelf: 'flex-end', marginTop: 7, paddingVertical: 3 },
  announcementReadText: { color: NAVY, fontSize: 10, fontWeight: '800' },
  archiveButton: { minHeight: 43, borderWidth: 1, borderColor: '#C8D1DF', borderRadius: 10, backgroundColor: '#FFFFFF', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 5 },
  archiveButtonText: { color: NAVY, fontSize: 11, fontWeight: '800' },

  // Events
  eventsHeader: { backgroundColor: NAVY },
  eventsHeaderControls: { paddingHorizontal: 17, paddingBottom: 14 },
  eventsTabs: { flexDirection: 'row', gap: 9, marginBottom: 12 },
  eventsTab: { flex: 1, minHeight: 34, borderRadius: 8, borderWidth: 1, borderColor: '#4A6CA7', backgroundColor: '#15458F', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  eventsTabActive: { backgroundColor: GOLD, borderColor: GOLD },
  eventsTabText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
  eventsTabTextActive: { color: NAVY },
  eventsSearch: { height: 39, borderRadius: 9, backgroundColor: '#16448C', borderWidth: 1, borderColor: '#2C5595', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 11, gap: 8 },
  eventsSearchInput: { flex: 1, fontSize: 10, color: '#FFFFFF', paddingVertical: 0 },
  eventsListContent: { paddingHorizontal: 15, paddingTop: 17, paddingBottom: 24 },
  eventListCard: { padding: 13, borderRadius: 15, marginBottom: 13 },
  eventListTop: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  eventListCopy: { flex: 1 },
  eventListMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 },
  eventPoints: { color: '#BA9B16', fontSize: 10, fontWeight: '800' },
  eventListTitle: { color: INK, fontSize: 15, fontWeight: '900', lineHeight: 19, marginBottom: 5 },
  eventListMetaText: { color: '#7A879A', fontSize: 10, lineHeight: 17 },
  eventListBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 13, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#F0F2F6' },
  eventFootnote: { color: '#1A9564', fontSize: 10, fontWeight: '700' },
  eventActionButton: { minHeight: 34, borderRadius: 9, backgroundColor: NAVY, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
  eventActionButtonGreen: { backgroundColor: '#159766' },
  eventActionButtonText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
  eventsArchiveButton: { minHeight: 43, borderWidth: 1.2, borderColor: '#B7C3D3', backgroundColor: '#FFFFFF', borderRadius: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 50 },
  modalShade: { flex: 1, backgroundColor: 'rgba(12,25,48,0.42)', justifyContent: 'center', alignItems: 'center', padding: 25 },
  eventModal: { width: '100%', backgroundColor: '#FFFFFF', borderRadius: 17, padding: 18 },
  eventModalTitle: { color: NAVY, fontSize: 16, fontWeight: '900', textAlign: 'center', marginBottom: 14 },
  eventModalDetails: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  eventModalCopy: { flex: 1 },
  eventModalName: { color: INK, fontSize: 14, fontWeight: '900', lineHeight: 18, marginBottom: 6 },
  eventModalMeta: { color: MUTED, fontSize: 10, lineHeight: 18 },
  eventModalActions: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginTop: 18 },
  eventCancelButton: { flex: 1, height: 40, borderWidth: 1, borderColor: '#DCE2EA', borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  eventCancelText: { color: '#617089', fontSize: 11, fontWeight: '800' },
  eventProceedButton: { flex: 1, height: 40, borderRadius: 9, backgroundColor: NAVY, alignItems: 'center', justifyContent: 'center' },
  eventProceedText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },

  // Profile
  profileContent: { paddingHorizontal: 18, paddingTop: 19, paddingBottom: 28, backgroundColor: '#FFFFFF', flexGrow: 1 },
  profileHero: { alignItems: 'center', paddingBottom: 19 },
  profileAvatarWrap: { width: 106, height: 106, marginBottom: 13, position: 'relative' },
  profileAvatar: { width: 106, height: 106, borderRadius: 53, backgroundColor: '#F0F1F3', alignItems: 'center', justifyContent: 'center' },
  profileCamera: { width: 29, height: 29, borderRadius: 15, backgroundColor: NAVY, borderWidth: 2, borderColor: '#FFFFFF', position: 'absolute', right: 0, bottom: 1, alignItems: 'center', justifyContent: 'center' },
  profileName: { color: '#151B28', fontSize: 20, fontWeight: '900', marginTop: 2 },
  profileDegree: { color: '#333D4E', fontSize: 11, fontWeight: '600', marginTop: 4 },
  profileContactList: { width: '80%', marginTop: 22, gap: 10 },
  profileContactRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  profileContactText: { flex: 1, color: '#29384F', fontSize: 11 },
  profileMenuCard: { borderRadius: 15, paddingHorizontal: 14, paddingVertical: 1, marginTop: 5 },
  profileMenuRow: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 14, borderBottomWidth: 1, borderBottomColor: '#EFF1F4' },
  profileMenuRowLast: { borderBottomWidth: 0 },
  profileMenuText: { flex: 1, color: NAVY, fontSize: 13, fontWeight: '800' },
  profileEditCard: { marginBottom: 13 },
  profileSectionTitle: { color: NAVY, fontSize: 13, fontWeight: '900', marginBottom: 10 },
  profileEditField: { marginBottom: 10 },
  profileEditLabel: { color: MUTED, fontSize: 10, marginBottom: 4 },
  profileEditInput: { minHeight: 39, borderWidth: 1, borderColor: LINE, borderRadius: 8, paddingHorizontal: 10, color: INK, fontSize: 12 },
  profileSaveButton: { minHeight: 42, backgroundColor: NAVY, borderRadius: 9, alignItems: 'center', justifyContent: 'center', marginTop: 5 },
  profileSaveButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },

  // Messages
  messagesHeader: { backgroundColor: NAVY },
  messagesTopLine: { height: 73, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 13, gap: 9 },
  messageBack: { width: 32, alignItems: 'flex-start' },
  officeAvatar: { width: 40, height: 40, borderRadius: 22, backgroundColor: GOLD, alignItems: 'center', justifyContent: 'center' },
  messagesTitleCopy: { flex: 1 },
  messagesTitle: { color: '#FFFFFF', fontSize: 14, fontWeight: '900' },
  messagesSubtitle: { color: '#D6E1F0', fontSize: 9, marginTop: 3 },
  messageInfo: { width: 30, alignItems: 'flex-end' },
  officeDetailsStrip: { backgroundColor: '#16488F', paddingHorizontal: 16, paddingVertical: 10, gap: 7 },
  officeDetailsLine: { color: '#E3EBF7', fontSize: 9, lineHeight: 14 },
  chatShortcuts: { height: 54, backgroundColor: '#FFFFFF', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: 5, borderBottomWidth: 1, borderBottomColor: '#E8ECF2' },
  chatShortcut: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 5 },
  chatShortcutText: { color: '#45536A', fontSize: 9, fontWeight: '700' },
  chatScroll: { flex: 1, backgroundColor: '#FFFFFF' },
  chatScrollContent: { paddingHorizontal: 13, paddingVertical: 16, gap: 14 },
  chatToday: { alignSelf: 'center', color: '#9AA5B4', fontSize: 9, fontWeight: '800', backgroundColor: '#F3F5F8', paddingHorizontal: 13, paddingVertical: 5, borderRadius: 12 },
  chatMessageRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, maxWidth: '93%' },
  chatMessageRowMine: { alignSelf: 'flex-end' },
  chatMessageRowOffice: { alignSelf: 'flex-start' },
  chatOfficeBadge: { width: 30, height: 30, borderRadius: 16, backgroundColor: NAVY, alignItems: 'center', justifyContent: 'center' },
  chatBubble: { maxWidth: '88%', borderRadius: 13, paddingHorizontal: 12, paddingTop: 10, paddingBottom: 7 },
  chatBubbleMine: { backgroundColor: NAVY, borderBottomRightRadius: 3 },
  chatBubbleOffice: { backgroundColor: '#F4F6F8', borderBottomLeftRadius: 3 },
  chatSender: { color: NAVY, fontSize: 10, fontWeight: '900', marginBottom: 5 },
  chatMessageText: { color: '#303E52', fontSize: 11, lineHeight: 16 },
  chatMessageTextMine: { color: '#FFFFFF' },
  chatMessageTime: { color: '#929EAE', fontSize: 8, textAlign: 'right', marginTop: 5 },
  chatMessageTimeMine: { color: '#D4DFEF' },
  messageComposer: { minHeight: 55, backgroundColor: '#FFFFFF', borderTopWidth: 1, borderColor: '#E9EDF2', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, gap: 8 },
  attachButton: { width: 32, height: 38, alignItems: 'center', justifyContent: 'center' },
  messageComposerInput: { flex: 1, backgroundColor: '#F6F7F9', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 9, maxHeight: 80, color: INK, fontSize: 11 },
  messageSendButton: { width: 39, height: 39, borderRadius: 20, backgroundColor: NAVY, alignItems: 'center', justifyContent: 'center' },

  // Yearbook
  yearbookContent: { padding: 15, paddingBottom: 26 },
  batchSelectCard: { padding: 14, marginBottom: 14 },
  batchSelectLabel: { color: NAVY, fontSize: 11, fontWeight: '900', marginBottom: 10 },
  batchSelectButton: { height: 43, borderWidth: 1, borderColor: '#E0E5EC', borderRadius: 9, paddingHorizontal: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  batchSelectValue: { flex: 1, color: '#46546A', fontSize: 11 },
  yearbookStatusCard: { padding: 15, marginBottom: 13 },
  yearbookStatusHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
  yearbookOverline: { color: '#8995A7', fontSize: 9, fontWeight: '700', letterSpacing: 0.6 },
  yearbookStatusTitle: { color: INK, fontSize: 17, fontWeight: '900', marginTop: 4 },
  yearbookStatusBadge: { alignItems: 'flex-end', gap: 4 },
  yearbookStatusSub: { color: '#159768', fontSize: 9, fontWeight: '800' },
  verifiedStrip: { backgroundColor: '#E9F8F1', borderRadius: 11, padding: 11, flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 18 },
  verifiedIcon: { width: 32, height: 32, borderRadius: 18, backgroundColor: '#1AA36B', alignItems: 'center', justifyContent: 'center' },
  verifiedTitle: { color: '#18784F', fontSize: 11, fontWeight: '900' },
  verifiedText: { color: '#55806E', fontSize: 9, marginTop: 3, lineHeight: 13 },
  verifiedDate: { color: '#55806E', fontSize: 8 },
  productionHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  productionTitle: { color: NAVY, fontSize: 11, fontWeight: '900' },
  productionValue: { color: NAVY, fontSize: 10, fontWeight: '900' },
  progressTrack: { height: 9, backgroundColor: '#EDF0F4', borderRadius: 6, overflow: 'hidden' },
  progressFill: { height: 9, backgroundColor: GOLD, borderRadius: 6 },
  productionSteps: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 15, marginBottom: 17 },
  productionStep: { width: '24%', alignItems: 'center', gap: 6 },
  productionStepIcon: { width: 26, height: 26, borderRadius: 14, backgroundColor: '#E5E9EF', alignItems: 'center', justifyContent: 'center' },
  productionStepDone: { backgroundColor: '#1BA36B' },
  productionStepCurrent: { backgroundColor: '#F5C928' },
  productionStepText: { color: '#79859A', fontSize: 8, textAlign: 'center' },
  yearbookDetailRows: { borderTopWidth: 1, borderTopColor: '#EEF1F5', paddingTop: 13, gap: 13 },
  yearbookDetailRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  yearbookDetailTitle: { color: INK, fontSize: 10, fontWeight: '800' },
  yearbookDetailText: { color: '#78869B', fontSize: 9, marginTop: 3 },
  yearbookNoticeCard: { marginBottom: 12, padding: 13 },
  yearbookNoticeHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  yearbookNoticeTitle: { color: NAVY, fontSize: 10, fontWeight: '900' },
  yearbookNoticeText: { color: '#718096', fontSize: 9, lineHeight: 15, marginBottom: 4 },
  yearbookContact: { height: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1, borderColor: '#C7D0DD', borderRadius: 9, backgroundColor: '#FFFFFF' },
  yearbookContactText: { color: NAVY, fontSize: 11, fontWeight: '800' },
  smallDisclaimer: { color: '#9AA4B2', fontSize: 8, lineHeight: 12, textAlign: 'center', marginTop: 10, marginBottom: 6 },
  pickerModal: { width: '100%', borderRadius: 15, backgroundColor: '#FFFFFF', padding: 18 },
  pickerItem: { minHeight: 45, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: '#EEF0F4' },
  pickerItemLabel: { color: INK, fontSize: 12, fontWeight: '700' },
  pickerClose: { height: 38, alignItems: 'center', justifyContent: 'center', marginTop: 9 },
  pickerCloseText: { color: NAVY, fontSize: 11, fontWeight: '800' },

  // Engagement
  engagementContent: { padding: 15, paddingBottom: 25 },
  engagementIntro: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 13 },
  engagementIntroTitle: { color: INK, fontSize: 11, fontWeight: '900' },
  engagementIntroSub: { color: '#8994A4', fontSize: 10, marginTop: 4 },
  pointsCard: { padding: 16, marginBottom: 17, borderRadius: 16 },
  pointsCardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pointsOverline: { color: '#5F6FA5', fontSize: 10, fontWeight: '900' },
  pointsNumber: { color: NAVY, fontSize: 36, fontWeight: '900', marginTop: 3 },
  pointsUnit: { color: '#5F6E83', fontSize: 12, fontWeight: '700' },
  pointsStar: { width: 66, height: 66, borderRadius: 36, backgroundColor: '#F6C600', alignItems: 'center', justifyContent: 'center' },
  pointsProgressHeader: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 17, marginBottom: 7 },
  pointsProgressLabel: { color: '#5F6E83', fontSize: 9, fontWeight: '800' },
  pointsProgressTrack: { height: 8, borderRadius: 5, backgroundColor: '#E8EDF4', overflow: 'hidden' },
  pointsProgressFill: { height: 8, backgroundColor: NAVY, borderRadius: 5 },
  pointsInfoStrip: { backgroundColor: '#F3F6FB', borderRadius: 9, flexDirection: 'row', alignItems: 'center', gap: 8, padding: 9, marginTop: 13 },
  pointsInfoText: { flex: 1, color: '#56657C', fontSize: 9, lineHeight: 13 },
  pointsCardActions: { flexDirection: 'row', marginTop: 14, gap: 8 },
  pointsAction: { flex: 1, minHeight: 36, borderRadius: 8, borderWidth: 1, borderColor: '#E3E7EE', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  pointsActionActive: { backgroundColor: '#F1F5FC', borderColor: '#DFE6F2' },
  pointsActionText: { color: '#68758A', fontSize: 9, fontWeight: '700' },
  pointsActionTextActive: { color: NAVY, fontWeight: '900' },
  activityListCard: { paddingHorizontal: 13, paddingVertical: 2, marginBottom: 15 },
  activityListRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: '#F0F2F5' },
  activityListIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  activityListTitle: { color: INK, fontSize: 11, fontWeight: '900' },
  activityListDetail: { color: '#8994A4', fontSize: 9, marginTop: 3, lineHeight: 13 },
  pointsEmpty: { color: MUTED, fontSize: 10, paddingVertical: 14 },
  rewardRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 9 },
  rewardIcon: { width: 38, height: 38, borderRadius: 11, backgroundColor: '#FFF3C9', alignItems: 'center', justifyContent: 'center' },
  rewardCost: { color: NAVY, fontSize: 9, fontWeight: '900', marginTop: 4 },
  rewardButton: { paddingHorizontal: 12, minHeight: 32, backgroundColor: NAVY, borderRadius: 8, justifyContent: 'center' },
  rewardButtonText: { color: '#FFFFFF', fontSize: 9, fontWeight: '800' },
  historyListCard: { paddingHorizontal: 14 },
  historyRow: { minHeight: 61, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, borderBottomColor: '#EDF0F4' },
  historyCheck: { width: 26, height: 26, borderRadius: 14, backgroundColor: '#1AA36B', alignItems: 'center', justifyContent: 'center' },
  historyPoints: { color: '#169765', fontSize: 10, fontWeight: '900' },

  // Jobs
  jobsContent: { padding: 15, paddingBottom: 25 },
  jobsHeaderAction: { width: 31, height: 31, backgroundColor: GOLD, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  jobFilterRow: { flexDirection: 'row', gap: 8, paddingVertical: 13 },
  jobFilterChip: { minHeight: 31, borderRadius: 18, borderWidth: 1, borderColor: '#DFE4EC', backgroundColor: '#FFFFFF', justifyContent: 'center', paddingHorizontal: 14 },
  jobFilterChipActive: { backgroundColor: NAVY, borderColor: NAVY },
  jobFilterChipText: { color: '#69778C', fontSize: 10, fontWeight: '700' },
  jobFilterChipTextActive: { color: '#FFFFFF', fontWeight: '900' },
  jobCard: { marginBottom: 12, padding: 13 },
  jobCardTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  companyMonogram: { width: 42, height: 42, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  companyPurple: { backgroundColor: '#6B55D8' },
  companyNavy: { backgroundColor: NAVY },
  companyCyan: { backgroundColor: '#119BC7' },
  companyMonogramText: { color: '#FFFFFF', fontSize: 12, fontWeight: '900' },
  jobCardCopy: { flex: 1 },
  jobTitle: { color: INK, fontSize: 13, fontWeight: '900' },
  jobCompany: { color: '#637189', fontSize: 10, fontWeight: '700', marginTop: 4 },
  jobLocation: { color: '#78869B', fontSize: 10, marginTop: 12 },
  jobTags: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 9, flexWrap: 'wrap' },
  jobFooter: { borderTopWidth: 1, borderTopColor: '#EDF0F4', marginTop: 11, paddingTop: 9, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  jobPosted: { color: '#9AA4B2', fontSize: 9 },
  viewJobButton: { paddingVertical: 4, paddingHorizontal: 7 },
  viewJobText: { color: NAVY, fontSize: 10, fontWeight: '900' },
  jobDetailsModal: { width: '100%', maxHeight: '90%', backgroundColor: '#FFFFFF', borderRadius: 18, padding: 17 },
  modalHandle: { width: 38, height: 4, borderRadius: 4, backgroundColor: '#DDE2E9', alignSelf: 'center', marginBottom: 13 },
  jobModalTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  jobModalCompany: { color: MUTED, fontSize: 11, fontWeight: '700', marginTop: -6, marginBottom: 8 },
  jobPosterImage: { width: '100%', height: 255, backgroundColor: '#FFFFFF', marginVertical: 6 },
  jobModalDescription: { color: '#647187', fontSize: 10, lineHeight: 15, marginTop: 7 },
  jobModalMeta: { color: '#778499', fontSize: 10, marginTop: 8 },
  jobApplyButton: { height: 42, backgroundColor: NAVY, borderRadius: 9, alignItems: 'center', justifyContent: 'center', marginTop: 14 },
  jobApplyText: { color: '#FFFFFF', fontSize: 11, fontWeight: '900' },

  // Contact
  contactContent: { flexGrow: 1, paddingHorizontal: 28, paddingTop: 30, backgroundColor: '#FFFFFF' },
  contactHero: { alignItems: 'center', marginBottom: 40 },
  contactAvatar: { width: 100, height: 100, borderRadius: 52, backgroundColor: '#F0F1F3', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  contactHeroTitle: { color: NAVY, fontSize: 17, fontWeight: '900' },
  contactHeroSubtitle: { color: '#768297', fontSize: 11, textAlign: 'center', lineHeight: 16, marginTop: 6, maxWidth: 250 },
  contactDetails: { gap: 23, paddingHorizontal: 10 },
  contactInfoRow: { flexDirection: 'row', alignItems: 'center', gap: 17 },
  contactInfoText: { color: '#27364D', fontSize: 12, lineHeight: 17 },
  contactUs: { color: NAVY, fontSize: 20, fontWeight: '900', textAlign: 'center', marginTop: 58 },

  // More menu
  morePage: { flex: 1, backgroundColor: '#FFFFFF' },
  moreBlueArea: { flex: 1.42, backgroundColor: NAVY, borderBottomLeftRadius: 36, borderBottomRightRadius: 36, paddingTop: 50, paddingHorizontal: 22, overflow: 'hidden' },
  moreClose: { position: 'absolute', top: 17, right: 18, zIndex: 2, padding: 5 },
  moreBrandRow: { flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 24 },
  moreMenu: { paddingLeft: 7 },
  moreMenuItem: { height: 47, flexDirection: 'row', alignItems: 'center', gap: 14 },
  moreMenuDivider: { borderTopWidth: 1, borderTopColor: '#FFFFFF35', marginTop: 13, paddingTop: 12, height: 60 },
  moreMenuText: { color: '#E4EBF7', fontSize: 14, fontWeight: '600' },
  logoutMenuItem: { height: 47, flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 4 },
  logoutMenuText: { color: '#E16B70', fontSize: 14, fontWeight: '700' },
  moreWhiteFooter: { flex: 0.58, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', marginTop: -20, paddingTop: 15 },
  churchMottoImage: { width: '85%', height: '100%' },

  // Settings, policy and about
  settingsContent: { padding: 16, paddingBottom: 25 },
  settingsGroupTitle: { color: '#244B88', fontSize: 11, fontWeight: '900', letterSpacing: 0.7, marginTop: 12, marginBottom: 9 },
  settingsCard: { paddingHorizontal: 14, paddingVertical: 2 },
  settingRow: { minHeight: 66, borderBottomWidth: 1, borderBottomColor: '#EFF1F5', flexDirection: 'row', alignItems: 'center', gap: 12 },
  settingTitle: { color: NAVY, fontSize: 12, fontWeight: '800' },
  settingDescription: { color: '#8793A4', fontSize: 10, marginTop: 4 },
  toggleTrack: { width: 39, height: 23, borderRadius: 14, backgroundColor: '#DDE2E9', padding: 3, justifyContent: 'center' },
  toggleTrackOn: { backgroundColor: NAVY },
  toggleThumb: { width: 17, height: 17, borderRadius: 9, backgroundColor: '#FFFFFF' },
  toggleThumbOn: { alignSelf: 'flex-end' },
  settingLink: { height: 48, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#EFF1F5' },
  closeHeader: { height: 60, backgroundColor: NAVY, paddingHorizontal: 17, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  closeHeaderTitle: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  policyContent: { padding: 18, paddingBottom: 30, backgroundColor: '#FFFFFF' },
  policyTitle: { color: '#192334', fontSize: 18, fontWeight: '900' },
  policyUpdated: { color: '#8994A4', fontSize: 10, marginTop: 7, marginBottom: 14 },
  policyHeading: { color: '#243A5B', fontSize: 12, fontWeight: '900', marginTop: 15, marginBottom: 6 },
  policyParagraph: { color: '#39485D', fontSize: 10, lineHeight: 16, textAlign: 'left' },
  aboutContent: { flexGrow: 1, backgroundColor: '#FFFFFF', padding: 18, paddingTop: 23 },
  aboutText: { color: '#29384D', fontSize: 11, lineHeight: 18, marginBottom: 16 },

  // Notifications
  notificationOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.23)', justifyContent: 'center', alignItems: 'center', padding: 26 },
  notificationCard: { width: '100%', borderRadius: 14, backgroundColor: '#FFFFFF', padding: 16, shadowColor: '#14223A', shadowOpacity: 0.13, shadowRadius: 16, elevation: 8 },
  notificationHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  notificationUnread: { color: '#334055', fontSize: 10, fontWeight: '900' },
  notificationRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  notificationMedal: { width: 42, height: 42, borderRadius: 22, backgroundColor: '#FFF5C8', alignItems: 'center', justifyContent: 'center' },
  notificationTitle: { color: INK, fontSize: 13, fontWeight: '900' },
  notificationPoints: { color: '#C49B00', fontSize: 16, fontWeight: '900', marginTop: 3 },
  notificationBody: { color: '#7C8899', fontSize: 10, lineHeight: 15, marginTop: 10 },
  notificationViewButton: { borderTopWidth: 1, borderTopColor: '#EEF1F5', marginTop: 14, paddingTop: 13, alignItems: 'center' },
  notificationViewText: { color: NAVY, fontSize: 11, fontWeight: '800' },
});
