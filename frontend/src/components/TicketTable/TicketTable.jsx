import React, { useState } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  TableSortLabel,
  TablePagination,
  Box,
  TextField,
  MenuItem,
  InputAdornment,
  IconButton,
  Typography,
  Stack,
  useTheme,
  useMediaQuery,
  Grid,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import StatusBadge from '../StatusBadge/StatusBadge';
import PriorityBadge from '../PriorityBadge/PriorityBadge';
import TicketCard from '../TicketCard/TicketCard';
import ArrowForwardIosIcon from '@mui/icons-material/ArrowForwardIos';

const TicketTable = ({ tickets, onTicketClick, categories = [], statuses = [] }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  // Filtering & Search states
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // Sorting states
  const [orderBy, setOrderBy] = useState('createdDate');
  const [order, setOrder] = useState('desc');

  // Pagination states
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);

  // Handlers
  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    setPage(0);
  };

  const handleClearSearch = () => {
    setSearchTerm('');
    setPage(0);
  };

  const handleCategoryChange = (e) => {
    setCategoryFilter(e.target.value);
    setPage(0);
  };

  const handleStatusChange = (e) => {
    setStatusFilter(e.target.value);
    setPage(0);
  };

  const handleRequestSort = (property) => {
    const isAsc = orderBy === property && order === 'asc';
    setOrder(isAsc ? 'desc' : 'asc');
    setOrderBy(property);
  };

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  // Filtered and Sorted tickets logic
  const filteredTickets = tickets
    .filter((ticket) => {
      const matchSearch =
        ticket.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        ticket.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        ticket.description.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchCategory = categoryFilter === 'All' || ticket.category === categoryFilter;
      const matchStatus = statusFilter === 'All' || ticket.status === statusFilter;

      return matchSearch && matchCategory && matchStatus;
    })
    .sort((a, b) => {
      let fieldA = a[orderBy];
      let fieldB = b[orderBy];

      if (orderBy === 'assignedTo') {
        fieldA = a.assignedTo?.name || '';
        fieldB = b.assignedTo?.name || '';
      } else if (orderBy === 'createdBy') {
        fieldA = a.createdBy?.name || '';
        fieldB = b.createdBy?.name || '';
      }

      if (fieldA < fieldB) return order === 'asc' ? -1 : 1;
      if (fieldA > fieldB) return order === 'asc' ? 1 : -1;
      return 0;
    });

  // Paginated tickets
  const paginatedTickets = filteredTickets.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  const formattedDate = (dateString) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <Box>
      {/* Search and Filters panel */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        sx={{ mb: 3 }}
        alignItems="center"
      >
        <TextField
          label="Search tickets"
          variant="outlined"
          size="small"
          value={searchTerm}
          onChange={handleSearchChange}
          fullWidth
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon color="action" />
                </InputAdornment>
              ),
              endAdornment: searchTerm && (
                <InputAdornment position="end">
                  <IconButton size="small" onClick={handleClearSearch} edge="end">
                    <ClearIcon />
                  </IconButton>
                </InputAdornment>
              ),
            }
          }}
          sx={{ flexGrow: 1 }}
        />

        <TextField
          select
          label="Category"
          value={categoryFilter}
          onChange={handleCategoryChange}
          size="small"
          sx={{ minWidth: { xs: '100%', sm: 150 } }}
        >
          <MenuItem value="All">All Categories</MenuItem>
          {categories.map((cat) => (
            <MenuItem key={cat} value={cat}>
              {cat}
            </MenuItem>
          ))}
        </TextField>

        <TextField
          select
          label="Status"
          value={statusFilter}
          onChange={handleStatusChange}
          size="small"
          sx={{ minWidth: { xs: '100%', sm: 150 } }}
        >
          <MenuItem value="All">All Statuses</MenuItem>
          {statuses.map((stat) => (
            <MenuItem key={stat} value={stat}>
              {stat}
            </MenuItem>
          ))}
        </TextField>
      </Stack>

      {filteredTickets.length === 0 ? (
        <Paper
          sx={{
            py: 8,
            px: 2,
            textAlign: 'center',
            backgroundColor: 'background.paper',
          }}
        >
          <Typography variant="h6" color="text.secondary" gutterBottom>
            No tickets found
          </Typography>
          <Typography variant="body2" color="text.disabled">
            Try adjusting your search query or filters.
          </Typography>
        </Paper>
      ) : isMobile ? (
        // Mobile Layout: Responsive cards
        <Box>
          <Grid container spacing={2}>
            {paginatedTickets.map((ticket) => (
              <Grid item xs={12} key={ticket.id}>
                <TicketCard ticket={ticket} onClick={onTicketClick} />
              </Grid>
            ))}
          </Grid>
          <TablePagination
            component="div"
            count={filteredTickets.length}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
            rowsPerPageOptions={[5, 10, 25]}
            sx={{ mt: 2 }}
          />
        </Box>
      ) : (
        // Desktop Layout: Responsive MUI Table
        <Paper sx={{ width: '100%', overflow: 'hidden' }}>
          <TableContainer>
            <Table sx={{ minWidth: 650 }}>
              <TableHead>
                <TableRow>
                  <TableCell>
                    <TableSortLabel
                      active={orderBy === 'id'}
                      direction={orderBy === 'id' ? order : 'asc'}
                      onClick={() => handleRequestSort('id')}
                    >
                      Ticket ID
                    </TableSortLabel>
                  </TableCell>
                  <TableCell>
                    <TableSortLabel
                      active={orderBy === 'title'}
                      direction={orderBy === 'title' ? order : 'asc'}
                      onClick={() => handleRequestSort('title')}
                    >
                      Title
                    </TableSortLabel>
                  </TableCell>
                  <TableCell>Category</TableCell>
                  <TableCell>
                    <TableSortLabel
                      active={orderBy === 'priority'}
                      direction={orderBy === 'priority' ? order : 'asc'}
                      onClick={() => handleRequestSort('priority')}
                    >
                      Priority
                    </TableSortLabel>
                  </TableCell>
                  <TableCell>
                    <TableSortLabel
                      active={orderBy === 'status'}
                      direction={orderBy === 'status' ? order : 'asc'}
                      onClick={() => handleRequestSort('status')}
                    >
                      Status
                    </TableSortLabel>
                  </TableCell>
                  <TableCell>
                    <TableSortLabel
                      active={orderBy === 'assignedTo'}
                      direction={orderBy === 'assignedTo' ? order : 'asc'}
                      onClick={() => handleRequestSort('assignedTo')}
                    >
                      Assigned To
                    </TableSortLabel>
                  </TableCell>
                  <TableCell>
                    <TableSortLabel
                      active={orderBy === 'createdDate'}
                      direction={orderBy === 'createdDate' ? order : 'asc'}
                      onClick={() => handleRequestSort('createdDate')}
                    >
                      Created Date
                    </TableSortLabel>
                  </TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paginatedTickets.map((ticket) => (
                  <TableRow
                    key={ticket.id}
                    hover
                    onClick={() => onTicketClick(ticket.id)}
                    sx={{ cursor: 'pointer', '&:last-child cell': { border: 0 } }}
                  >
                    <TableCell fontWeight={600} color="primary.main">
                      {ticket.id}
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {ticket.title}
                    </TableCell>
                    <TableCell>{ticket.category}</TableCell>
                    <TableCell>
                      <PriorityBadge priority={ticket.priority} />
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={ticket.status} />
                    </TableCell>
                    <TableCell color="text.secondary">
                      {ticket.assignedTo?.name || (
                        <span style={{ fontStyle: 'italic', opacity: 0.5 }}>Unassigned</span>
                      )}
                    </TableCell>
                    <TableCell>{formattedDate(ticket.createdDate)}</TableCell>
                    <TableCell align="right">
                      <IconButton size="small" color="primary">
                        <ArrowForwardIosIcon sx={{ fontSize: 14 }} />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <TablePagination
            rowsPerPageOptions={[5, 10, 25]}
            component="div"
            count={filteredTickets.length}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
          />
        </Paper>
      )}
    </Box>
  );
};

export default TicketTable;
